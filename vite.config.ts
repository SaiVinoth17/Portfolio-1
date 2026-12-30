import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

const vercelEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } })
  .process?.env?.VERCEL_ENV;
// Allow indexing only on production builds; keep preview/staging protected.
const robotsContent = vercelEnv === "preview" ? "noindex,nofollow" : "index,follow";

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: "aevion-robots-meta",
      transformIndexHtml(html) {
        return html.replace(
          "<!-- __ROBOTS_META__ -->",
          `<meta name="robots" content="${robotsContent}" />`,
        );
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/three/build/three.core")) return "geometry";
          if (id.includes("/three/build/")) return "renderer";
        },
      },
    },
  },
});
