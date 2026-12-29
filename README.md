# We Breathe Through the Movie — Personal Edition (starter)

## What's included
- Personal cinematic homepage
- Popular movies and movie search through server-side TMDb endpoints
- Movie details, synopsis and cast
- Browser-local watchlist and movie diary with personal rating/notes
- Basic server-side caching headers

## Deploy on Vercel
1. Upload this folder to a GitHub repository.
2. Import the repository into Vercel.
3. In Vercel → Project → Settings → Environment Variables, add:
   - Name: `TMDB_API_KEY`
   - Value: your TMDb API Read Access Token (Bearer token) or compatible v3 API key.
4. Redeploy the project.
5. Open the deployed site.

## Important
- Keep the TMDb credential in Vercel Environment Variables. Do not put it in frontend HTML or commit it to GitHub.
- TMDb attribution and usage terms apply. This project is an independent, non-commercial personal starter and is not endorsed by TMDb.
- Watchlist and diary currently use browser localStorage. They remain on this browser/device only; clearing browser storage removes them. A later phase can add Supabase authentication and cloud sync.
- This starter uses TMDb's official API. It does not scrape sites whose terms prohibit scraping. Letterboxd and Rotten Tomatoes data require authorized access/licensing.
