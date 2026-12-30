import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const media = String(req.query.media || "all").toLowerCase();
  const time = String(req.query.time || "week").toLowerCase();
  if (!["all", "movie", "tv"].includes(media) || !["day", "week"].includes(time)) return res.status(400).json({ error: "Invalid trending filters" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  try {
    const response = await tmdbFetch(`trending/${media}/${time}`, { language: "en-US", page: 1 }, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Trending lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ results: data.results || [] });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}