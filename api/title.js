import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const id = String(req.query.id || "");
  const media = String(req.query.media || "movie").toLowerCase();
  if (!/^\d+$/.test(id)) return res.status(400).json({ error: "A valid title ID is required" });
  if (!["movie", "tv"].includes(media)) return res.status(400).json({ error: "A valid media type is required" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  try {
    const append = media === "movie" ? "credits,external_ids,release_dates,videos,images" : "credits,external_ids,content_ratings,videos,images";
    const response = await tmdbFetch(`${media}/${id}`, { append_to_response: append, language: "en-US" }, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Title lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json({ ...data, media_type: media });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}