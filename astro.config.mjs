import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://cellscript.dev",
  base: "/",
  output: "static",
  redirects: {
    "/translation": "/porting/",
    "/translation/report": "/porting/report/",
  },
  devToolbar: {
    enabled: false,
  },
  vite: {
    resolve: {
      alias: {
        buffer: "buffer/",
      },
    },
    define: {
      global: "globalThis",
    },
    optimizeDeps: {
      include: ["buffer"],
    },
  },
});
