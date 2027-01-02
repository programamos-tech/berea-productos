import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getStorefrontChromeForRequest } from "@/lib/tenant-context";
import { publicHostname, resolveTenantFromHost } from "@/lib/tenancy";

const BEREA_PURPLE = "#7a4fe0";

// Ruta y no `manifest.ts`: ese archivo manda sobre el manifiesto propio del panel.
async function manifest(): Promise<MetadataRoute.Manifest> {
  const host = resolveTenantFromHost(publicHostname(await headers()));
  const isStore =
    host.kind === "tenant" || host.kind === "legacy" || host.kind === "local";
  if (isStore) {
    const chrome = await getStorefrontChromeForRequest();
    return {
      name: chrome.name,
      short_name: chrome.name,
      description: chrome.description,
      start_url: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: chrome.theme.primary,
      lang: "es",
      icons: [
        {
          src: "/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
      ],
    };
  }

  return {
    name: "Berea Comercios",
    short_name: "Berea",
    description: "Berea Comercios · Sistema para comercios",
    start_url: "/",
    display: "standalone",
    background_color: BEREA_PURPLE,
    theme_color: BEREA_PURPLE,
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
}

export async function GET() {
  return Response.json(await manifest(), {
    headers: { "Content-Type": "application/manifest+json" },
  });
}
