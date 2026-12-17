import type { Route } from "./+types/project-detail";
import ProjectDetailPage from "../pages/ProjectDetails";
import { getProjectBySlug } from "../lib/db.server";
import { residenceSchemaMeta, socialMeta } from "../lib/seo";

const PROJECT_SEO_OVERRIDES: Record<string, any> = {
  felecia: {
    metaTitle: "Felecia 2 & 3 BHK Homes in Mansarovar, Jaipur",
    metaDescription:
      "Explore Felecia 2 & 3 BHK premium homes in Mansarovar, Jaipur. Get project details and schedule a site visit.",
    coverImage:
      "https://searchabode-assets.s3.ap-southeast-2.amazonaws.com/projects/images/1773738089896-felecia.jpg",
  },
  floresta: {
    metaTitle: "Floresta 3 & 4 BHK Flats in Mansarovar, Jaipur",
    metaDescription:
      "Explore Floresta 3 & 4 BHK luxury flats in Mansarovar, Jaipur, near ISKCON Temple. Get project details and schedule a site visit.",
    coverImage:
      "https://searchabode-assets.s3.ap-southeast-2.amazonaws.com/projects/images/1773741565374-florestaInt.jpg",
  },
};

export const meta: Route.MetaFunction = ({ loaderData, params }) => {
  const project = loaderData?.project;
  const slugKey = (params.slug || "").toLowerCase();
  const override = PROJECT_SEO_OVERRIDES[slugKey];

  const title =
    override?.metaTitle ||
    project?.metaTitle ||
    (project?.title ? `${project.title} | Reliant Housing Jaipur` : "Project Details | Reliant Housing");

  const description =
    override?.metaDescription ||
    project?.metaDescription ||
    project?.description ||
    "Explore luxury apartments in Jaipur by Reliant Housing.";

  const coverImage =
    override?.coverImage ||
    project?.coverImage ||
    project?.image ||
    "https://www.relianthousing.in/favicon.png";

  const path = `/projects/${project?.slug || params.slug || ""}`;

  return [
    ...socialMeta({
      title,
      description,
      path,
      image: coverImage,
    }),
    ...residenceSchemaMeta(project, path, override),
  ];
};

export async function loader({ params }: Route.LoaderArgs) {
  const slug = params.slug || "";
  const project = await getProjectBySlug(slug);
  return { project };
}

export default function ProjectDetail() {
  return <ProjectDetailPage />;
}

