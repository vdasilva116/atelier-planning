import type { MetadataRoute } from "next";
import { site, siteTitle } from "@/config/site";

/** Manifeste web : rend l'app installable (écran d'accueil, plein écran). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteTitle,
    short_name: site.product || site.brand,
    description: site.description,
    start_url: "/planner/moi",
    display: "standalone",
    background_color: "#fbf9f4",
    theme_color: "#fbf9f4",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Android découpe l'icône en rond : le dessin tient dans la zone sûre.
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
