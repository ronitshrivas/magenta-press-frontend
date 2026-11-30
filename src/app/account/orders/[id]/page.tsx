import type { Metadata } from "next";
import { OrderDetailClient } from "@/components/OrderDetailClient";
export const metadata: Metadata = { title: "Order details", robots: { index: false, follow: false } };
export default function OrderPage() { return <OrderDetailClient />; }
