import type { Route } from "./+types/home";
import IndexPage from "../pages/index";
import { getAllProjects } from "../lib/db.server";

export const meta: Route.MetaFunction = () => [
  { title: "Best Builder in Mansarovar Jaipur | Reliant Housing" },
  {
    name: "description",
    content:
      "Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations.",
  },
  {
    name: "keywords",
    content:
      "Best Builder in Mansarovar, Best Property in Mansarovar, Luxury Project in Mansarovar, Flats in Mansarovar Jaipur, 2 BHK Flats in Mansarovar, 3 BHK Flats in Mansarovar, Budget Flats in Mansarovar, Luxury Project in Mansarovar",
  },
  { property: "og:title", content: "Best Builder in Mansarovar Jaipur | Reliant Housing" },
  {
    property: "og:description",
    content:
      "Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations.",
  },
  { property: "og:url", content: "https://relianthousing.in/" },
  { property: "og:image", content: "https://relianthousing.in/favicon.png" },
];

export async function loader() {
  const projects = await getAllProjects();
  return { projects };
}

export default function Home() {
  return <IndexPage />;
}
