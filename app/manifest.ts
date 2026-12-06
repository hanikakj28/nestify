import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nestify — Dementia Care Companion",
    short_name: "Nestify",
    description: "Calm, voice-guided daily care for your loved ones",
    start_url: "/protected",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#facc15",
    icons: [
      {
        src: "/app icon.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}