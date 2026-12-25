import { Suspense } from "react";
import type { Metadata } from "next";
import UnsubscribeClient from "@/components/UnsubscribeClient";
import { BookLoader } from "@/components/BookLoader";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<div className="book-loader-pageview"><BookLoader size="lg" label="Loading preferences" /></div>}>
      <UnsubscribeClient />
    </Suspense>
  );
}
