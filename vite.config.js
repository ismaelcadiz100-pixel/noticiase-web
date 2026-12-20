import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { adsenseHeadTags, adsTxtContent } from "./src/lib/adsense.js";

// AdSense: inserta su código en <head> y genera ads.txt solo si hay ID de editor en site.js.
function adsensePlugin() {
  return {
    name: "noticiase-adsense",
    transformIndexHtml(html) {
      const tags = adsenseHeadTags();
      return tags ? html.replace(/(<meta charset="[^"]*"\s*\/?>)/i, `$1\n    ${tags}`) : html;
    },
    closeBundle() {
      const txt = adsTxtContent();
      if (txt) fs.writeFileSync(path.resolve("dist/ads.txt"), txt);
    },
  };
}

function swBuildHashPlugin() {
  return {
    name: "noticiase-sw-build-hash",
    closeBundle() {
      const swPath = path.resolve("dist/sw.js");
      if (!fs.existsSync(swPath)) return;
      const sha = (process.env.GITHUB_SHA || "").slice(0, 8);
      const stamp = sha || Date.now().toString(36);
      const raw = fs.readFileSync(swPath, "utf8");
      fs.writeFileSync(swPath, raw.replace(/__SW_BUILD_HASH__/g, `v20-${stamp}`));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), swBuildHashPlugin(), adsensePlugin()],
  build: {
    outDir: "dist",
    sourcemap: false,
    target: "es2020",
    rollupOptions: {
      output: {
        // React y react-dom (también react-dom/client y scheduler) van en «vendor», que casi nunca cambia:
        // así el navegador lo guarda en caché entre publicaciones y solo vuelve a bajar el código de la web.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("lucide-react")) return "icons";
          if (/node_modules\/(react|react-dom|react-router|scheduler|cookie|set-cookie-parser)\//.test(id)) return "vendor";
          return undefined;
        },
      },
    },
  },
});
