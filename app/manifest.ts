import type { MetadataRoute } from "next"

/**
 * PWA manifest. Lets founders install Drafted to their home screen and open
 * straight into the capture-first dashboard — the on-the-go "drop a thought"
 * flow. Icons live in /public/icons.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Drafted OS",
    short_name: "Drafted OS",
    description: "Drop a thought. We write your LinkedIn posts in your voice.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    orientation: "portrait",
    // Puts Drafted in the native share sheet. Shared text/url lands in the
    // capture flow at /dashboard/share — drop a thought from anywhere.
    share_target: {
      action: "/dashboard/share",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
