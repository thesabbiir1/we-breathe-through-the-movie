export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const key = process.env.TMDB_API_KEY;

  if (!key) {
    return res.status(500).json({
      error: "TMDB_API_KEY is not configured"
    });
  }

  try {
    const url = new URL(
      "https://api.themoviedb.org/3/movie/popular"
    );

    url.searchParams.set("api_key", key);
    url.searchParams.set("language", "en-US");
    url.searchParams.set("page", "1");

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.status_message || "Popular movies lookup failed"
      });
    }

    res.setHeader(
      "Cache-Control",
      "s-maxage=900, stale-while-revalidate=1800"
    );

    return res.status(200).json({
      results: data.results || []
    });

  } catch (error) {
    return res.status(502).json({
      error: "Could not reach TMDb"
    });
  }
}
