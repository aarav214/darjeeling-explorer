import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [],
      manifest: {
        name: "Darjeeling Explorer",
        short_name: "Explore DG",
        description: "Discover, explore and experience Darjeeling.",
        theme_color: "#101714",
        background_color: "#101714",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        icons: [],
      },
    }),
  ],

  server: {
    proxy: {
      "/api/adventure": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/api/game": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/api/explore": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
