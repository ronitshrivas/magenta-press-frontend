import type { Metadata, Viewport } from "next";
import { DM_Sans, Inter, JetBrains_Mono, Newsreader, Plus_Jakarta_Sans, Roboto } from "next/font/google";
import { SiteChrome } from "@/components/SiteChrome";
import { Toasts } from "@/components/Toasts";
import { StoreProvider } from "@/components/StoreProvider";
import { ClientRuntime } from "@/components/ServiceWorker";
import { PageTransition } from "@/components/PageTransition";
import { getCategories, getCms, getProductSummaries } from "@/lib/server/catalogue";
import "./globals.css";

const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", display: "swap" });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-roboto", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter", display: "swap" });
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "MagentaPress — Books & living wisdom", template: "%s | MagentaPress" },
  description: "Explore MagentaPress books by Sri M and selected authors across languages and editions.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.ico", apple: "/assets/icons/icon-192.png" },
  openGraph: { type: "website", siteName: "MagentaPress", title: "MagentaPress — Books & living wisdom", description: "Carefully edited books across languages and editions." },
  robots: { index: true, follow: true }
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#A80D4F" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [products, categories, cms] = await Promise.all([getProductSummaries(), getCategories(), getCms()]);
  const organization = {
    "@context": "https://schema.org", "@type": "Organization", name: "MagentaPress",
    url: siteUrl, logo: `${siteUrl}/assets/logos/magentapress-logo.png`, email: "info@magentapress.in"
  };
  return <html lang="en" className={`${newsreader.variable} ${roboto.variable} ${jakarta.variable} ${dmSans.variable} ${jetbrains.variable} ${inter.variable}`}>
    <body>
      <ClientRuntime>
        <StoreProvider initialProducts={products} initialCategories={categories} initialCms={cms}>
          <SiteChrome>
            <PageTransition>{children}</PageTransition>
          </SiteChrome>
          <Toasts />
        </StoreProvider>
      </ClientRuntime>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} />
    </body>
  </html>;
}
