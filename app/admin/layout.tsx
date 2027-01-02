import type { Metadata, Viewport } from "next";
import { Fira_Sans } from "next/font/google";
import Script from "next/script";
import { AccountSwitchLoadingProvider } from "@/components/admin/AccountSwitchLoading";
import { AdminThemeProvider } from "@/components/admin/AdminThemeProvider";

const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

/**
 * La tienda y la landing usan Poppins con la misma variable. Se cambia en `:root`
 * (y no en un contenedor) para que también la tomen los modales en `document.body`.
 */
const ADMIN_FONT_CSS = `html:root{--font-poppins:${firaSans.style.fontFamily}}`;

export const metadata: Metadata = {
  title: {
    default: "Berea Comercios",
    template: "%s · Berea Comercios",
  },
  applicationName: "Berea Comercios",
  appleWebApp: {
    capable: true,
    title: "Berea Comercios",
    statusBarStyle: "default",
  },
  icons: {
    // En la pestaña solo cabe la «b»; el logo completo va en la app instalada.
    icon: [
      { url: "/berea/app-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/berea/app-favicon-96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [{ url: "/berea/app-apple-180.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/admin/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
  colorScheme: "light dark",
};

/** Aplica theme-color / color-scheme antes del paint según localStorage del admin. */
const ADMIN_THEME_BOOT = `(function(){try{var t=localStorage.getItem("tiendas-admin-theme");if(t!=="dark"&&t!=="light")t="light";var c=t==="dark"?"#09090b":"#ffffff";document.documentElement.style.colorScheme=t;document.documentElement.style.backgroundColor=c;var metas=document.querySelectorAll('meta[name="theme-color"]');if(!metas.length){var m=document.createElement("meta");m.setAttribute("name","theme-color");document.head.appendChild(m);metas=document.querySelectorAll('meta[name="theme-color"]');}metas.forEach(function(m){m.setAttribute("content",c);m.removeAttribute("media");});var a=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(!a){a=document.createElement("meta");a.setAttribute("name","apple-mobile-web-app-status-bar-style");document.head.appendChild(a);}a.setAttribute("content",t==="dark"?"black-translucent":"default");}catch(e){}})();`;

/** Android avisa que se puede instalar antes de que cargue React: se guarda para después. */
const INSTALL_BOOT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__bereaInstall=e;});`;

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: ADMIN_FONT_CSS }} />
      <Script
        id="admin-theme-boot"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: ADMIN_THEME_BOOT }}
      />
      <Script
        id="admin-install-boot"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: INSTALL_BOOT }}
      />
      <AdminThemeProvider>
        <AccountSwitchLoadingProvider>{children}</AccountSwitchLoadingProvider>
      </AdminThemeProvider>
    </>
  );
}
