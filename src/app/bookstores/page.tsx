import type { Metadata } from "next";
import { BookstoreMap } from "@/components/BookstoreMap";

export const metadata: Metadata = { title: "Bookstores", description: "Find MagentaPress books in stores across India. Browse verified bookstore listings by city.", alternates: { canonical: "/bookstores" } };

export default function BookstoresPage() {
  return <BookstoreMap />;
}
