import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    target: ["es2020", "safari15", "chrome90"],
    rollupOptions: { output: { manualChunks: { three: ["three"] } } },
  },
});
