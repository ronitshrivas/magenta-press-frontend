import type { Metadata } from "next";
import { AccountLayout } from "@/components/AccountLayout";
export const metadata: Metadata = { title: "Account", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return <AccountLayout>{children}</AccountLayout>; }
