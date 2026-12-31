import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  const category = String(req.query.category || "now-playing").toLowerCase();
  if (category !== "now-playing") return res.status(400).json({ error: "Unsupported movie category" });
  const page = Math.min(20, Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1));
  try {
    const response = await tmdbFetch("movie/now_playing", { language: "en-US", page, region: "BD" }, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Now playing lookup failed" });
    const results = (data.results || []).map(item => ({ ...item, media_type: "movie" }));
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ results, page: data.page || page, total_pages: data.total_pages || 1, category, media: "movie" });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}
