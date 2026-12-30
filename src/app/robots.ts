import type { MetadataRoute } from "next";
import { SITE_URL, absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/account",
          "/checkout",
          "/cart",
          "/api/b",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/adjustment-payment",
          "/newsletter/unsubscribe",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml", SITE_URL),
    host: SITE_URL,
  };
}
