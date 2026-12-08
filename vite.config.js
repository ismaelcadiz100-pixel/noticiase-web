import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function swBuildHashPlugin() {
  return {
    name: "noticiase-sw-build-hash",
    closeBundle() {
      const swPath = path.resolve("dist/sw.js");
      if (!fs.existsSync(swPath)) return;
      const sha = (process.env.GITHUB_SHA || "").slice(0, 8);
      const stamp = sha || Date.now().toString(36);
      const raw = fs.readFileSync(swPath, "utf8");
      fs.writeFileSync(swPath, raw.replace(/__SW_BUILD_HASH__/g, `v17-${stamp}`));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), swBuildHashPlugin()],
  build: {
    outDir: "dist",
    sourcemap: false,
    target: "es2020",
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router"],
          icons: ["lucide-react"],
        },
      },
    },
  },
});
