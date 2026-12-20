import { BookLoader } from "@/components/BookLoader";

export default function Loading() {
  return <main className="book-loader-pageview" aria-busy="true"><BookLoader size="lg" label="Loading page" /></main>;
}
