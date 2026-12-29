export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const id = String(req.query.id || "");
  if (!/^\d+$/.test(id)) return res.status(400).json({ error: "A valid movie ID is required" });

  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured on the server" });

  try {
    const url = new URL(`https://api.themoviedb.org/3/movie/${id}`);
    url.searchParams.set("append_to_response", "credits");
    url.searchParams.set("language", "en-US");
    const response = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Movie lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: "Could not reach the movie data provider" });
  }
}
