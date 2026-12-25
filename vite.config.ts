import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// The published page may talk only to GitHub's API, so nothing on it can send the token elsewhere by request.
const policy: Plugin = {
  name: "content-policy",
  apply: "build",
  transformIndexHtml: () => [{
    tag: "meta",
    injectTo: "head-prepend",
    attrs: {
      "http-equiv": "Content-Security-Policy",
      content: "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:; connect-src https://api.github.com; base-uri 'none'; form-action 'none'",
    },
  }],
};

// Everything is inlined, so docs/index.html is the whole app in one file. GitHub Pages serves docs/.
export default defineConfig({
  build: { outDir: "docs" },
  plugins: [policy, react(), tailwindcss(), viteSingleFile()],
});
