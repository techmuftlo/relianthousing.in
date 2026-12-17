import type { Route } from "./+types/home";
import IndexPage from "../pages/index";
import { getAllProjects } from "../lib/db.server";
import { organizationSchemaMeta, socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () => [
  ...socialMeta({
    title: "Best Builder in Mansarovar Jaipur | Reliant Housing",
    description:
      "Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations.",
    path: "/",
    image: "/images/bg.png",
  }),
  {
    name: "keywords",
    content:
      "Best Builder in Mansarovar, Best Property in Mansarovar, Luxury Project in Mansarovar, Flats in Mansarovar Jaipur, 2 BHK Flats in Mansarovar, 3 BHK Flats in Mansarovar, Budget Flats in Mansarovar, Luxury Project in Mansarovar",
  },
  ...organizationSchemaMeta(),
];

export async function loader() {
  const projects = await getAllProjects();
  return { projects };
}

export default function Home() {
  return <IndexPage />;
}
