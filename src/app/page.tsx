import { HomeExperience } from "@/components/HomeExperience";
import { getNewsPosts } from "@/lib/server/catalogue";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const news = await getNewsPosts(1, 3).then(result => result.items).catch(() => []);
  return <HomeExperience news={news} />;
}
