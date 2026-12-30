import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const query = String(req.query.q || "").trim();
  if (!query) return res.status(400).json({ error: "Missing search query" });
  if (query.length > 120) return res.status(400).json({ error: "Search query is too long" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  try {
    const response = await tmdbFetch("search/multi", {
      query, include_adult: false, language: String(req.query.language || "en-US")
    }, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "TMDb search failed" });
    const results = (data.results || []).filter(item => ["movie", "tv", "person"].includes(item.media_type));
    res.setHeader("Cache-Control", "s-maxage=180, stale-while-revalidate=600");
    return res.status(200).json({ results, page: data.page, total_pages: data.total_pages });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}