import type { Metadata } from "next";
import { CartClient } from "@/components/CartClient";

export const metadata: Metadata = { title: "Shopping cart", robots: { index: false, follow: false } };
export default function CartPage() { return <CartClient />; }
