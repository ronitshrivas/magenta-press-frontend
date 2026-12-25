import { Suspense } from "react";
import type { Metadata } from "next";
import AdjustmentPaymentClient from "@/components/AdjustmentPaymentClient";
import { BookLoader } from "@/components/BookLoader";

export const metadata: Metadata = { title: "Adjustment payment", robots: { index: false, follow: false } };

export default function AdjustmentPaymentPage() {
  return (
    <Suspense fallback={<div className="book-loader-pageview"><BookLoader size="lg" label="Loading payment details" /></div>}>
      <AdjustmentPaymentClient />
    </Suspense>
  );
}
