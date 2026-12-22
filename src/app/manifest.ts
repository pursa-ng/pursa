import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pursa",
    short_name: "Pursa",
    description: "The team wallet ledger.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fb",
    theme_color: "#033473",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
