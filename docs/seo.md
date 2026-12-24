# Savitri Livings SEO deployment

Deploy the frontend as a Vercel Vite project with its root set to `frontend` and the backend as the existing Express service. Run `npm run build` in the frontend and deploy the updated backend as well.

Set these environment variables in the frontend project:

- `SITE_URL` and `VITE_SITE_URL` to the same public origin, currently `https://home-decor-inky.vercel.app`. Change both if the public domain changes.
- `SEO_API_URL` to the public backend origin. Keep the frontend's existing `VITE_API_URL` configured for the same backend.
- `GOOGLE_SITE_VERIFICATION` to the content value from the Search Console HTML verification tag, if using that verification method.
- `VITE_GA4_MEASUREMENT_ID` to the GA4 measurement ID, if using analytics. Visitors can enable or revoke analytics in Privacy & Permissions. Page views omit query strings.

Rebuild after changing Vite variables. Submit `/sitemap.xml` in Search Console. Vercel functions return route-specific HTML metadata and structured data before JavaScript runs. The sitemap includes public static routes and paginated public backend records. If the backend is unavailable, the index temporarily falls back to static routes. Private previews are not cached. CMS metadata can override route defaults.

The static Vite output alone cannot provide per-route server-rendered metadata on arbitrary static hosts. Use the included Vercel routing and functions for that behavior. Verify the deployed sitemap and URL inspection in Search Console after deployment.
