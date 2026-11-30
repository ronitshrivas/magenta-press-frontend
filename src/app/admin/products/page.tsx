import { getProducts } from "@/lib/server/catalogue";
import { AdminProducts } from "@/components/AdminProducts";
export const dynamic = "force-dynamic";
export default async function ProductsAdminPage() { return <AdminProducts initialProducts={await getProducts()} />; }
