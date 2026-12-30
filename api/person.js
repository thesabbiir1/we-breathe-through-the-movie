import { tmdbFetch } from "../lib/tmdb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const id = String(req.query.id || "");
  if (!/^\\d+$/.test(id)) return res.status(400).json({ error: "A valid person ID is required" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured" });
  try {
    const response = await tmdbFetch(`person/${id}`, { append_to_response: "combined_credits,external_ids", language: "en-US" }, key);
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Person lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json({ ...data, credits: data.combined_credits || { cast: [], crew: [] } });
  } catch {
    return res.status(502).json({ error: "Could not reach TMDb" });
  }
}