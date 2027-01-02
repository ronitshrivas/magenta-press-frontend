import type { Metadata, Viewport } from "next";
import { SiteChrome } from "@/components/SiteChrome";
import { Toasts } from "@/components/Toasts";
import { StoreProvider } from "@/components/StoreProvider";
import { ClientRuntime } from "@/components/ServiceWorker";
import { DEFAULT_OG_IMAGE, DEFAULT_SEO_KEYWORDS, SITE_NAME, SITE_URL, absoluteUrl, safeJsonLd } from "@/lib/seo";
import { getCategories, getCms, getProductSummaries } from "@/lib/server/catalogue";
import "./globals.css";
import "./editorial.css";
import "./reader.css";
import "./portal.css";
import "./workspace.css";
import "./admin-forms.css";
import "./typography.css";

const defaultTitle = "MagentaPress — Spiritual Books by Sri M & Living Wisdom";
const defaultDescription =
  "Discover and buy MagentaPress books by Sri M and selected authors — including Apprenticed to a Himalayan Master, yoga, meditation, Vedanta, and multilingual editions across 15 languages.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: defaultTitle, template: "%s | MagentaPress" },
  description: defaultDescription,
  keywords: [...DEFAULT_SEO_KEYWORDS],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.ico", apple: "/assets/icons/icon-192.png" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: SITE_NAME,
    title: defaultTitle,
    description: defaultDescription,
    url: SITE_URL,
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: "MagentaPress — Books by Sri M & living wisdom" }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#A80D4F" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [products, categories, cms] = await Promise.all([getProductSummaries(), getCategories(), getCms()]);
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl("/assets/logos/magentapress-logo.png"),
      email: "info@magentapress.in",
      sameAs: [
        "https://www.facebook.com/magentapress.in",
        "https://www.instagram.com/magentapresspublication",
        "https://youtube.com/c/TheSatsangFoundation",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/search?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <ClientRuntime>
          <StoreProvider initialProducts={products} initialCategories={categories} initialCms={cms}>
            <SiteChrome>
              <main className="min-h-[60dvh]">{children}</main>
            </SiteChrome>
            <Toasts />
          </StoreProvider>
        </ClientRuntime>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
        />
      </body>
    </html>
  );
}
