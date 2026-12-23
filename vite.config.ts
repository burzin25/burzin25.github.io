import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// Two real pages (home and /resume/) so every address works on GitHub Pages with no routing tricks.
// VITE_BASE is set by the deploy workflow: "/" for a user site, "/<repo>/" for a project site.
export default defineConfig({
  base: process.env.VITE_BASE ?? "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        resume: fileURLToPath(new URL("./resume/index.html", import.meta.url)),
        tpl: fileURLToPath(new URL("./tpl/index.html", import.meta.url)),
        docmind: fileURLToPath(new URL("./docmind/index.html", import.meta.url)),
        loop: fileURLToPath(new URL("./loop/index.html", import.meta.url)),
        sap: fileURLToPath(new URL("./sap/index.html", import.meta.url)),
        ops: fileURLToPath(new URL("./ops/index.html", import.meta.url)),
        anomaly: fileURLToPath(new URL("./anomaly/index.html", import.meta.url)),
      },
    },
  },
});
