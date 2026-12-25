import { Suspense } from "react";
import type { Metadata } from "next";
import ResetPasswordClient from "@/components/ResetPasswordClient";
import { BookLoader } from "@/components/BookLoader";

export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="book-loader-pageview"><BookLoader size="lg" label="Loading reset password" /></div>}>
      <ResetPasswordClient />
    </Suspense>
  );
}
