import type { MetadataRoute } from "next";

// Es una ruta y no `manifest.ts` porque Next solo admite ese archivo en la raíz de app.
const manifest: MetadataRoute.Manifest = {
  name: "Berea Comercios",
  short_name: "Berea",
  description: "Sistema para comercios",
  id: "/admin",
  start_url: "/admin",
  scope: "/admin",
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#ffffff",
  lang: "es",
  icons: [
    {
      src: "/berea/app-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    },
    {
      src: "/berea/app-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    },
    {
      // Android recorta este con su propia forma.
      src: "/berea/app-maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};

export function GET() {
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
