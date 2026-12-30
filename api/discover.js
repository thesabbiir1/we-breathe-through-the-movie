import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });

  const kind = String(req.query.kind || "annual");
  const year = Number(req.query.year || new Date().getUTCFullYear());
  if (!["annual", "box-office", "top-rated", "anticipated"].includes(kind)) {
    return res.status(400).json({ error: "Unsupported discovery category" });
  }
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return res.status(400).json({ error: "Invalid year" });
  }

  const today = new Date().toISOString().slice(0, 10);
  const start = `${year}-01-01`;
  const end = year === new Date().getUTCFullYear() ? today : `${year}-12-31`;
  const params = { language: "en-US", page: 1, include_adult: false };

  if (kind === "annual") {
    Object.assign(params, {
      sort_by: "vote_average.desc",
      "primary_release_date.gte": start,
      "primary_release_date.lte": end,
      "vote_count.gte": 50
    });
  } else if (kind === "box-office") {
    Object.assign(params, { sort_by: "revenue.desc", "vote_count.gte": 100 });
  } else if (kind === "top-rated") {
    Object.assign(params, { sort_by: "vote_average.desc", "vote_count.gte": 1000 });
  } else {
    Object.assign(params, {
      sort_by: "popularity.desc",
      "primary_release_date.gte": today,
      "vote_count.gte": 5
    });
  }

  try {
    const response = await tmdbFetch("discover/movie", params, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Movie discovery failed" });
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    return res.status(200).json({ results: data.results || [], page: data.page, total_pages: data.total_pages, year, kind });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}
