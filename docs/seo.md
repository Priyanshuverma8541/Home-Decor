# Savitri Livings SEO deployment

Deploy the frontend as a Vercel Vite project with its root set to `frontend` and the backend as the existing Express service. Run `npm run build` in the frontend and deploy the updated backend as well.

Set these environment variables in the frontend project:

- `SITE_URL` and `VITE_SITE_URL` to the same public origin, currently `https://home-decor-inky.vercel.app`. Change both if the public domain changes.
- `SEO_API_URL` to the public backend origin. Keep the frontend's existing `VITE_API_URL` configured for the same backend.
- `GOOGLE_SITE_VERIFICATION` to the content value from the Search Console HTML verification tag, if using that verification method.
- `VITE_GA4_MEASUREMENT_ID` to the GA4 measurement ID, if using analytics. Visitors can enable or revoke analytics in Privacy & Permissions. Page views omit query strings.

Rebuild after changing Vite variables. Submit `/sitemap.xml` in Search Console. Known routes are pre-rendered as static HTML during the build. Dynamic routes load the SPA immediately and receive their route-specific metadata in the browser. Vercel does not need to read build files from a serverless function to serve pages. The sitemap includes public static routes and paginated public backend records. If the backend is unavailable, the index temporarily falls back to static routes. Private previews use the SPA and receive noindex metadata in the browser. CMS metadata can override route defaults.

The static Vite output alone cannot provide per-route server-rendered metadata on arbitrary static hosts. Use the included Vercel routing for static route metadata and the SPA fallback. The sitemap function remains dynamic. Verify the deployed sitemap and URL inspection in Search Console after deployment.
