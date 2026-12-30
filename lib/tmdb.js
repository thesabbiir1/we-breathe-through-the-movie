/**
 * Shared TMDb request helper.
 * Supports TMDb Read Access Tokens (JWT/Bearer) and v3 API keys.
 */
export function tmdbFetch(path, params, credential) {
  const url = new URL(`https://api.themoviedb.org/3/${path}`);

  for (const [name, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(name, String(value));
    }
  }

  const token = String(credential || "").trim();
  const headers = { Accept: "application/json" };

  if (token.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    url.searchParams.set("api_key", token);
  }

  return fetch(url, { headers });
}
