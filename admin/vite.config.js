import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // ALIA's shared renderer lives in ../frontend. Dedupe these packages from
  // the Admin project root so Vite can resolve them when bundling sibling
  // source files in Vercel's isolated admin/ build environment.
  resolve: { dedupe: ["react", "react-dom", "@react-three/fiber", "three"] },
  server: { port: 5175 },
});
