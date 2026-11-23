import type { Route } from "./+types/projects";
import ProjectsPage from "../pages/Projects";
import { getAllProjects } from "../lib/db.server";

export const meta: Route.MetaFunction = () => [
  { title: "Residential Projects in Jaipur | 2, 3 & 4 BHK Flats | Reliant Housing" },
  {
    name: "description",
    content:
      "Explore premium residential projects by Reliant Housing in Mansarovar, Jaipur. Felecia and Floresta offering 2, 3 & 4 BHK luxury apartments.",
  },
  {
    property: "og:title",
    content: "Residential Projects in Jaipur | Reliant Housing",
  },
  {
    property: "og:description",
    content:
      "Explore premium residential projects by Reliant Housing in Mansarovar, Jaipur.",
  },
  { property: "og:url", content: "https://relianthousing.in/projects" },
];

export async function loader() {
  const projects = await getAllProjects();
  return { projects };
}

export default function Projects() {
  return <ProjectsPage />;
}

