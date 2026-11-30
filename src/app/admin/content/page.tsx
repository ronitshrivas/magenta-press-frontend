import { getPages } from "@/lib/server/catalogue";
import { AdminContent } from "@/components/AdminContent";
export const dynamic = "force-dynamic";
export default async function ContentAdminPage() { return <AdminContent initialPages={await getPages()} />; }
