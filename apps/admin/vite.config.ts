import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const domain = process.env.APP_DOMAIN ?? "multitenant.localhost";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter()],
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    include: [
      "@puckeditor/core",
      "@multitenant/blocks > @puckeditor/core/rsc",
      "@multitenant/api-client > openapi-fetch",
    ],
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    allowedHosts: [`.${domain}`, domain],
    hmr: {
      clientPort: Number(process.env.HTTP_PORT ?? 80),
    },
  },
});
