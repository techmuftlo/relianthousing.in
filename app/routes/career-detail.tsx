import type { Route } from "./+types/career-detail";
import CareerDetails from "../pages/carrer-detail";
import { getCareerBySlug } from "../lib/db.server";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = ({ loaderData, params }) => {
  const career = loaderData?.career;
  const title = career?.title ? `${career.title} | Reliant Housing Careers` : "Job Opening | Reliant Housing";
  const description = career?.description || "Join the Reliant Housing team in Jaipur.";
  const path = `/career/${career?.slug || params.slug || ""}`;

  return socialMeta({
    title,
    description,
    path,
    image: "/images/career.png",
  });
};

export async function loader({ params }: Route.LoaderArgs) {
  const slug = params.slug || "";
  const career = await getCareerBySlug(slug);
  return { career };
}

export default function CareerDetail() {
  return <CareerDetails />;
}

