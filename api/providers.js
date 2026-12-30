import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const id = String(req.query.id || "");
  const country = String(req.query.country || "BD").toUpperCase();
  if (!/^\\d+$/.test(id)) return res.status(400).json({ error: "A valid movie ID is required" });
  if (!/^[A-Z]{2}$/.test(country)) return res.status(400).json({ error: "A valid two-letter country code is required" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  try {
    const response = await tmdbFetch(`movie/${id}/watch/providers`, {}, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Streaming providers lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate=43200");
    return res.status(200).json({ country, data: data.results?.[country] || null, link: data.results?.[country]?.link || null });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}
