import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  // ALIA's shared renderer lives in ../frontend. Dedupe these packages from
  // the Admin project root so Vite can resolve them when bundling sibling
  // source files in Vercel's isolated admin/ build environment.
  resolve: {
    dedupe: ["react", "react-dom", "@react-three/fiber"],
    // The admin reuses ALIA components from ../frontend. Vercel installs only
    // admin/node_modules for this project, so bare imports inside those sibling
    // files must resolve from the admin project root instead of frontend/.
    alias: [
      {
        find: /^@met4citizen\/talkinghead$/,
        replacement: fileURLToPath(new URL("./node_modules/@met4citizen/talkinghead/modules/talkinghead.mjs", import.meta.url)),
      },
      {
        find: /^@react-three\/fiber$/,
        replacement: fileURLToPath(new URL("./node_modules/@react-three/fiber/dist/react-three-fiber.esm.js", import.meta.url)),
      },
      {
        find: /^three$/,
        replacement: fileURLToPath(new URL("./node_modules/three/build/three.module.js", import.meta.url)),
      },
    ],
  },
  server: { port: 5175 },
});
