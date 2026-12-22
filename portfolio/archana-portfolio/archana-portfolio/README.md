# Archana Singh: MERN portfolio
## Run
1. `cd server && cp .env.example .env` → fill MONGODB_URI, GEMINI_API_KEY. `npm i && npm run seed && npm run dev`
2. `cd client && npm i && npm run dev` (Vite proxies /api to :4000)
## Edit content
`server/src/data/profile.ts`, then `npm run seed`.
- Contact fields stay hidden until `publish.email / linkedin / phone` is true.
- `photoUrl` (Cloudinary public id or URL) and `resumeUrl` appear on the site once filled in.
- Real Revit/AutoCAD output: export the model to GLB (e.g. IFC or FBX → Blender → GLB, Draco-compressed), upload to Cloudinary, put the URL in a project's `glbUrl`. The project page then shows it instead of the illustrative scene.
## Measure performance
`?perf` on any URL shows an FPS panel. `npm run build && npm run preview`, then `npm run perf` runs Lighthouse.
## Deploy
- Client → Vercel (root `client`; set VITE_API_URL to the Render URL, VITE_CLOUDINARY_CLOUD). Replace YOUR-DOMAIN in `public/sitemap.xml` and `robots.txt`.
- Server → Render using `render.yaml`; set CLIENT_ORIGIN to the Vercel URL.
## Status
Written but NOT installed, type-checked or run (no network where it was built). Expect small fixes on first build.
