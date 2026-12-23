import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5176 },
  optimizeDeps: {
    // Keep TalkingHead's worklet beside its module during development.
    exclude: ['react-hot-toast', '@met4citizen/talkinghead', 'three']
  },
  ssr: {
    noExternal: ['three', '@react-three/fiber', '@react-three/drei']
  }
});
