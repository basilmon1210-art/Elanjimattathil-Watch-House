import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// devToolbar: the Astro bar at the bottom of the page only exists in `npm run dev`; it is not in the built site.
export default defineConfig({ devToolbar: { enabled: false }, vite: { plugins: [tailwindcss()] } });
