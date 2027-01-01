import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });

  const kind = String(req.query.kind || "annual");
  const media = String(req.query.media || "movie").toLowerCase();
  if (!["movie", "tv"].includes(media)) return res.status(400).json({ error: "Unsupported media type" });
  const allowed = ["annual", "box-office", "top-rated", "anticipated", "hidden-gems", "critically-acclaimed", "filtered", "tv-category", "now-playing"];
  if (!allowed.includes(kind)) return res.status(400).json({ error: "Unsupported discovery category" });

  const year = Number(req.query.year || new Date().getUTCFullYear());
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return res.status(400).json({ error: "Invalid year" });
  const today = new Date().toISOString().slice(0, 10);
  const dateField = media === "movie" ? "primary_release_date" : "first_air_date";
  const params = {
    language: String(req.query.ui_language || "en-US"),
    page: Math.min(20, Math.max(1, Number(req.query.page) || 1)),
    include_adult: false,
    sort_by: String(req.query.sort || "popularity.desc")
  };
  let endpoint = `discover/${media}`;

  if (kind === "tv-category") {
    if (media !== "tv") return res.status(400).json({ error: "TV categories require media=tv" });
    const category = String(req.query.category || "popular").toLowerCase();
    const tvCategories = ["popular", "trending", "top-rated", "airing-today", "on-the-air", "upcoming"];
    if (!tvCategories.includes(category)) return res.status(400).json({ error: "Unsupported TV category" });
    switch (category) {
      case "popular": endpoint = "tv/popular"; break;
      case "trending": endpoint = "trending/tv/week"; break;
      case "top-rated": endpoint = "tv/top_rated"; break;
      case "airing-today": endpoint = "tv/airing_today"; break;
      case "on-the-air": endpoint = "tv/on_the_air"; break;
      case "upcoming":
        endpoint = "discover/tv";
        Object.assign(params, { "first_air_date.gte": today, sort_by: "first_air_date.asc", include_null_first_air_dates: false });
        break;
    }
  }

  if (kind === "now-playing") {
    if (media !== "movie") return res.status(400).json({ error: "Now Playing is available for movies only" });
    endpoint = "movie/now_playing";
    params.region = "BD";
  }

  if (kind === "annual") Object.assign(params, { sort_by: "vote_average.desc", [dateField + ".gte"]: `${year}-01-01`, [dateField + ".lte"]: year === new Date().getUTCFullYear() ? today : `${year}-12-31`, "vote_count.gte": 50 });
  if (kind === "box-office") {
    Object.assign(params, { sort_by: "revenue.desc", "vote_count.gte": 10 });
    if (req.query.year) {
      params["primary_release_date.gte"] = `${year}-01-01`;
      params["primary_release_date.lte"] = `${year}-12-31`;
    }
  }
  if (kind === "top-rated" || kind === "critically-acclaimed") Object.assign(params, { sort_by: "vote_average.desc", "vote_count.gte": kind === "critically-acclaimed" ? 500 : 300 });
  if (kind === "anticipated") { Object.assign(params, { sort_by: "popularity.desc", [dateField + ".gte"]: today }); if (req.query.year) { params[dateField + ".lte"] = `${year}-12-31`; params[dateField + ".gte"] = `${Math.max(year, Number(today.slice(0,4)))}-01-01`; } }
  if (kind === "hidden-gems") Object.assign(params, { sort_by: "vote_average.desc", "vote_average.gte": 7, "vote_count.gte": 100, "vote_count.lte": 1500 });
  if (kind === "filtered") {
    if (req.query.genre) params.with_genres = String(req.query.genre).slice(0, 80);
    if (req.query.country) params.with_origin_country = String(req.query.country).slice(0, 2).toUpperCase();
    if (req.query.year) {
      params[dateField + ".gte"] = `${year}-01-01`;
      params[dateField + ".lte"] = `${year}-12-31`;
    }
    if (req.query.sort) {
      const requestedSort = String(req.query.sort).slice(0, 48);
      params.sort_by = media === "tv"
        ? requestedSort.replace("primary_release_date", "first_air_date")
        : requestedSort;
    }
    if (req.query.min_rating !== undefined && req.query.min_rating !== "") {
      const minRating = Number(req.query.min_rating);
      if (!Number.isFinite(minRating) || minRating < 0 || minRating > 10) {
        return res.status(400).json({ error: "Minimum rating must be between 0 and 10" });
      }
      params["vote_average.gte"] = minRating;
    }
  }
  if (req.query.region && media === "movie") params.region = String(req.query.region).slice(0, 2).toUpperCase();
  if (req.query.language) params.with_original_language = String(req.query.language).slice(0, 8);

  try {
    let response = await tmdbFetch(endpoint, params, key);
    let data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Discovery failed" });

    // Bangladesh's theatrical feed can be unusually sparse. If it returns
    // fewer than eight titles, broaden the listing to TMDb's default market
    // so the Now Playing shelf is useful rather than showing only 1–2 cards.
    let regionUsed = params.region || null;
    if (kind === "now-playing" && (data.results || []).length < 8) {
      const broaderParams = { ...params };
      delete broaderParams.region;
      response = await tmdbFetch(endpoint, broaderParams, key);
      const broaderData = await response.json();
      if (response.ok && (broaderData.results || []).length > (data.results || []).length) {
        data = broaderData;
        regionUsed = "default";
      }
    }

    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({
      results: (data.results || []).map(item => ({ ...item, media_type: media })),
      page: data.page,
      total_pages: data.total_pages,
      year,
      kind,
      media,
      ...(kind === "now-playing" ? { regionUsed } : {})
    });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}