import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteLoaderData,
} from "react-router";
import { useEffect } from "react";
import { HelmetProvider } from "react-helmet-async";
import ReactGA from "react-ga4";

import type { Route } from "./+types/root";
import "./app.css";
import "./height.css";

import Navigation from "./components/Navigation";
import CTAFooterCard from "./components/CTAFooterCard";
import HeroFooter from "./components/HeroFooter";
import { initTracking } from "./lib/utm";
import { gtag } from "./lib/gtag";

export const links: Route.LinksFunction = () => [
  { rel: "icon", type: "image/png", href: "/favicon.png" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Libre+Bodoni:ital,wght@0,400..700;1,400..700&display=swap",
  },
];

export const meta: Route.MetaFunction = () => [
  { title: "Reliant Housing | Premium 2, 3 & 4 BHK Flats in Jaipur" },
  { name: "author", content: "Reliant Housing" },
  { name: "robots", content: "index, follow" },
  {
    name: "description",
    content:
      "Discover premium 2, 3 & 4 BHK flats in Jaipur with Reliant Housing. Modern amenities, quality construction & timely delivery for your dream home.",
  },
  {
    property: "og:title",
    content: "Reliant Housing Jaipur – Premium Flats in Prime Locations",
  },
  {
    property: "og:description",
    content:
      "Explore premium 2, 3 & 4 BHK flats in Jaipur with modern amenities and great investment potential.",
  },
  { property: "og:type", content: "website" },
  { property: "og:url", content: "https://www.relianthousing.in" },
  { property: "og:image", content: "https://www.relianthousing.in/favicon.png" },
  { name: "twitter:card", content: "summary_large_image" },
  {
    name: "twitter:title",
    content: "Reliant Housing Jaipur – Premium Flats in Prime Locations",
  },
  {
    name: "twitter:description",
    content:
      "Explore Reliant Housing projects in Jaipur offering luxury living, smart designs & excellent connectivity.",
  },
  { name: "twitter:image", content: "https://www.relianthousing.in/favicon.png" },
];

export async function loader() {
  return {
    env: {
      VITE_RECAPTCHA_SITE_KEY:
        process.env.VITE_RECAPTCHA_SITE_KEY ||
        process.env.RECAPTCHA_SITE_KEY ||
        "",
    },
  };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const rootData = useRouteLoaderData<typeof loader>("root");
  const envPayload = JSON.stringify(rootData?.env ?? {}).replace(/</g, "\\u003c");

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__ENV__ = ${envPayload};`,
          }}
        />
        {/* Google Tag Manager */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-KV9SXPPX');`,
          }}
        />
        <Meta />
        <Links />
      </head>
      <body>
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-KV9SXPPX"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
      try {
        initTracking();
        ReactGA.initialize([
          { trackingId: "G-7TVN6XHCT1" },
          { trackingId: "AW-16658358392" },
        ]);
        ReactGA.send({ hitType: "pageview", page: pathname + search });
      } catch (e) {
        console.error("Tracking init error:", e);
      }
    }
  }, [pathname, search]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const handleGlobalClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const anchor = target.closest("a");
      const button = target.closest("button");

      // Check anchor clicks
      if (anchor) {
        const href = anchor.getAttribute("href") || anchor.getAttribute("to") || "";
        const text = (anchor.innerText || anchor.textContent || "").trim().toLowerCase();

        if (href.startsWith("tel:")) {
          gtag("event", "phone_click");
        } else if (href.startsWith("mailto:")) {
          gtag("event", "email_click");
        } else if (href.includes("wa.me") || href.includes("api.whatsapp.com")) {
          gtag("event", "whatsapp_click");
        } else if (
          href.includes("google.com/maps") ||
          href.includes("maps.app.goo.gl") ||
          href.includes("maps.google.com") ||
          text.includes("directions") ||
          text.includes("visit us")
        ) {
          gtag("event", "get_directions");
        } else if (href.includes("facebook.com")) {
          gtag("event", "social_click", { social_network: "facebook" });
        } else if (href.includes("instagram.com")) {
          gtag("event", "social_click", { social_network: "instagram" });
        } else if (href.includes("linkedin.com")) {
          gtag("event", "social_click", { social_network: "linkedin" });
        } else if (href.includes("youtube.com") || href.includes("youtu.be")) {
          if (href.includes("/@") || href.includes("/channel/") || href.includes("/c/")) {
            gtag("event", "social_click", { social_network: "youtube" });
          }
        } else if (href.includes("twitter.com") || href.includes("x.com")) {
          gtag("event", "social_click", { social_network: "twitter" });
        }

        if (text.includes("explore")) {
          gtag("event", "explore_project_click");
        } else if (text.includes("get in touch")) {
          gtag("event", "get_in_touch_click");
        } else if (
          text.includes("contact") &&
          !text.includes("get in touch") &&
          !text.includes("contact information")
        ) {
          gtag("event", "contact_click");
        }
      }

      // Check button clicks
      const clickedBtn =
        button ||
        target.closest(
          ".nav-cta, .mobile-cta, .contactCardButton, .home-banner-btn, .dual-btn, .submit-btn"
        );
      if (clickedBtn) {
        const text = (clickedBtn.textContent || "").trim().toLowerCase();
        if (text.includes("explore")) {
          gtag("event", "explore_project_click");
        } else if (text.includes("get in touch")) {
          gtag("event", "get_in_touch_click");
        } else if (
          text.includes("contact") &&
          !text.includes("get in touch") &&
          !text.includes("contact information")
        ) {
          gtag("event", "contact_click");
        }
      }
    };

    document.addEventListener("click", handleGlobalClick);
    return () => {
      document.removeEventListener("click", handleGlobalClick);
    };
  }, []);

  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <HelmetProvider>
      {!isAdminRoute && <Navigation />}
      <Outlet />
      {!isAdminRoute && <CTAFooterCard />}
      {!isAdminRoute && <HeroFooter />}
    </HelmetProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-24 p-8 container mx-auto text-center min-h-[60vh] flex flex-col items-center justify-center">
      <h1 className="text-5xl font-bold text-[#DD2A1B] mb-4">{message}</h1>
      <p className="text-gray-600 mb-6 max-w-md">{details}</p>
      <a
        href="/"
        className="px-6 py-2.5 bg-[#DD2A1B] text-white rounded-full font-medium hover:bg-black transition-colors"
      >
        Go back home
      </a>
      {stack && (
        <pre className="w-full mt-8 p-4 bg-gray-100 rounded text-left overflow-x-auto text-xs text-red-700">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
