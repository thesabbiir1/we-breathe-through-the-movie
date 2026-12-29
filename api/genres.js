export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured on the server" });
  try {
    const response = await fetch("https://api.themoviedb.org/3/genre/movie/list?language=en-US", {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" }
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "Genre lookup failed" });
    res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ genres: data.genres || [] });
  } catch {
    return res.status(502).json({ error: "Could not reach the movie data provider" });
  }
}
