import type { Metadata } from "next";
import { EnquiryForm } from "@/components/EnquiryForm";
export const metadata: Metadata = { title: "Enquiry", description: "Contact MagentaPress about books, orders and distribution." };
export default async function EnquiryPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) { return <EnquiryForm initialTopic={(await searchParams).topic || "General enquiry"} />; }
