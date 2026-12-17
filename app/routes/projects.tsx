import type { Route } from "./+types/projects";
import ProjectsPage from "../pages/Projects";
import { getAllProjects } from "../lib/db.server";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = () =>
  socialMeta({
    title: "Residential Projects in Jaipur | 2, 3 & 4 BHK Flats | Reliant Housing",
    description:
      "Explore premium residential projects by Reliant Housing in Mansarovar, Jaipur. Felecia and Floresta offering 2, 3 & 4 BHK luxury apartments.",
    path: "/projects",
    image: "/images/project-bg.jpg",
  });

export async function loader() {
  const projects = await getAllProjects();
  return { projects };
}

export default function Projects() {
  return <ProjectsPage />;
}

