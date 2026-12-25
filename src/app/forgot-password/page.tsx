import type { Metadata } from "next";
import ForgotPasswordClient from "@/components/ForgotPasswordClient";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
