import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Everything is inlined, so docs/index.html is the whole app in one file. GitHub Pages serves docs/.
export default defineConfig({
  build: { outDir: "docs" },
  plugins: [react(), tailwindcss(), viteSingleFile()],
});
