import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

const vercelEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } })
  .process?.env?.VERCEL_ENV;
// Allow indexing only on production builds; keep preview/staging protected.
const robotsContent = vercelEnv === "preview" ? "noindex,nofollow" : "index,follow";

export default defineConfig({
  plugins: [
    // Both loaders use the self-hosted WASM codecs in public/reference/vendor.
    // Resolve Three's unused default URLs before Vite emits duplicate binaries.
    {
      name: "aevion-local-codecs",
      apply: "build",
      enforce: "pre",
      transform(code, id) {
        if (!/three\/examples\/jsm\/loaders\/(DRACO|KTX2)Loader\.js$/.test(id)) return;
        return code.replace(
          /new URL\(\s*'\.\.\/libs\/(draco|basis)\/(?:gltf\/)?([\w.]+)'\s*,\s*import\.meta\.url\s*\)\.toString\(\)/g,
          (_, codec, file) => file === "draco_decoder.js"
            ? "null" // Same WASM-only mode as setDecoderPath({js, wasm}).
            : JSON.stringify("/reference/vendor/" + codec + "/" + file),
        );
      },
    },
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
