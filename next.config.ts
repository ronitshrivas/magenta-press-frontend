import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      { source: "/viewcart", destination: "/cart", permanent: false },
      { source: "/checkout-login", destination: "/login?next=/checkout", permanent: false },
      { source: "/myorders", destination: "/account/orders", permanent: false },
      { source: "/mywishlist", destination: "/account/wishlist", permanent: false },
      { source: "/mysettings", destination: "/account/settings", permanent: false },
      { source: "/addressbook", destination: "/account/addresses", permanent: false },
      { source: "/myreturns", destination: "/account/orders?view=returns", permanent: false },
      { source: "/mycancelledorders", destination: "/account/orders?view=cancelled", permanent: false },
      { source: "/resetpassword", destination: "/forgot-password", permanent: false },
      { source: "/reset-password", destination: "/forgot-password", permanent: false },
      { source: "/makepayment", destination: "/account/orders", permanent: false },
      { source: "/revieworder", destination: "/checkout", permanent: false },
      { source: "/shippingdetail", destination: "/checkout", permanent: false },
      { source: "/thankyou", destination: "/account/orders", permanent: false },
      { source: "/all-products", destination: "/shop/books", permanent: false },
      { source: "/latest-books", destination: "/shop/books?sort=newest", permanent: false },
      { source: "/free-samples", destination: "/samples", permanent: false },
      { source: "/page/free-samples", destination: "/samples", permanent: false },
      { source: "/news/:slug", destination: "/news", permanent: false }
    ];
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
      ]
    }];
  }
};
export default nextConfig;
