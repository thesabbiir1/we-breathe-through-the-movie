import { tmdbFetch } from "../lib/tmdb.js";

const categories = new Set(["popular", "trending", "top-rated", "airing-today", "on-the-air", "upcoming"]);

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });

  const category = String(req.query.category || "popular").toLowerCase();
  if (!categories.has(category)) return res.status(400).json({ error: "Unsupported TV category" });
  const page = Math.min(20, Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1));
  const today = new Date().toISOString().slice(0, 10);
  let endpoint;
  let params = { language: "en-US", page };

  switch (category) {
    case "popular": endpoint = "tv/popular"; break;
    case "trending": endpoint = "trending/tv/week"; break;
    case "top-rated": endpoint = "tv/top_rated"; break;
    case "airing-today": endpoint = "tv/airing_today"; break;
    case "on-the-air": endpoint = "tv/on_the_air"; break;
    case "upcoming":
      endpoint = "discover/tv";
      params = { ...params, "first_air_date.gte": today, sort_by: "first_air_date.asc", include_null_first_air_dates: false };
      break;
  }

  try {
    const response = await tmdbFetch(endpoint, params, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "TV discovery failed" });
    const results = (data.results || []).map(item => ({ ...item, media_type: "tv" }));
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ results, page: data.page || page, total_pages: data.total_pages || 1, category, media: "tv" });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}
