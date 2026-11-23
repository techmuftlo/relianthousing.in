import type { Route } from "./+types/career-detail";
import CareerDetails from "../pages/carrer-detail";
import { getCareerBySlug } from "../lib/db.server";

export const meta: Route.MetaFunction = ({ loaderData }) => {
  const career = loaderData?.career;
  const title = career?.title ? `${career.title} | Reliant Housing Careers` : "Job Opening | Reliant Housing";
  const description = career?.description || "Join the Reliant Housing team in Jaipur.";

  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
};

export async function loader({ params }: Route.LoaderArgs) {
  const slug = params.slug || "";
  const career = await getCareerBySlug(slug);
  return { career };
}

export default function CareerDetail() {
  return <CareerDetails />;
}

