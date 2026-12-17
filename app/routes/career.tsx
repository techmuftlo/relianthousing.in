import type { Route } from "./+types/career";
import Carrer from "../pages/career";
import { getAllCareers } from "../lib/db.server";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () =>
  socialMeta({
    title: "Careers | Join Reliant Housing Team",
    description: "Explore career opportunities and job openings at Reliant Housing in Jaipur.",
    path: "/career",
    image: "/images/career.png",
  });

export async function loader() {
  const careers = await getAllCareers();
  return { careers };
}

export default function Career() {
  return <Carrer />;
}

