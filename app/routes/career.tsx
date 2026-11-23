import type { Route } from "./+types/career";
import Carrer from "../pages/career";
import { getAllCareers } from "../lib/db.server";

export const meta: Route.MetaFunction = () => [
  { title: "Careers | Join Reliant Housing Team" },
  {
    name: "description",
    content: "Explore career opportunities and job openings at Reliant Housing in Jaipur.",
  },
  { property: "og:title", content: "Careers at Reliant Housing" },
  { property: "og:url", content: "https://relianthousing.in/career" },
];

export async function loader() {
  const careers = await getAllCareers();
  return { careers };
}

export default function Career() {
  return <Carrer />;
}

