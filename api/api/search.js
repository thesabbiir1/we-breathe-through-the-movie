export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  const query = String(req.query.q || "").trim();
  if (!query) return res.status(400).json({ error: "Missing search query" });
  if (query.length > 120) return res.status(400).json({ error: "Search query is too long" });

  const key = process.env.TMDB_API_KEY;
  if (!key) return res.status(500).json({ error: "TMDB_API_KEY is not configured on the server" });

  try {
    const url = new URL("https://api.themoviedb.org/3/search/movie");
    url.searchParams.set("query", query);
    url.searchParams.set("include_adult", "false");
    url.searchParams.set("language", "en-US");
    const response = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.status_message || "TMDb search failed" });
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json({ results: data.results || [] });
  } catch {
    return res.status(502).json({ error: "Could not reach the movie data provider" });
  }
}
