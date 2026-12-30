import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  try {
    const response = await tmdbFetch("movie/upcoming", {
      language: "en-US",
      page: 1,
      region: "BD"
    }, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Upcoming movies lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");
    return res.status(200).json({ results: data.results || [] });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}
