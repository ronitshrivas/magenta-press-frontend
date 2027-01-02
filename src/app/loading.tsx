import { BookLoader } from "@/components/BookLoader";

export default function Loading() {
  return <div className="book-loader-pageview route-loading" aria-busy="true"><BookLoader size="lg" label="Loading page" /></div>;
}
