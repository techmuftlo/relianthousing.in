import type { LoaderFunctionArgs } from "react-router";
import { getAllProjects, getPublishedBlogLinks } from "../lib/db.server";

function cleanText(value: unknown, maxLen = 200): string {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}

function escapeLabel(value: unknown): string {
  return cleanText(value, 160).replace(/[\[\]]/g, "");
}

export async function loader({ request }: LoaderFunctionArgs) {
  const baseUrl = (process.env.SITE_URL || "https://www.relianthousing.in").replace(/\/+$/, "");

  const [projects, blogs] = await Promise.all([
    getAllProjects(),
    getPublishedBlogLinks(),
  ]);

  const lines: string[] = [
    "# Reliant Housing",
    "",
    "> Reliant Housing is a trusted real estate builder in Jaipur delivering premium 2, 3 & 4 BHK homes with quality construction and excellent locations.",
    "",
    "## Main Pages",
    `- [Home](${baseUrl}/): Overview of Reliant Housing and featured residential developments in Jaipur.`,
    `- [About Us](${baseUrl}/about): Company background, leadership, and vision.`,
    `- [Projects](${baseUrl}/projects): Browse all residential projects in Jaipur.`,
    `- [Blogs](${baseUrl}/blogs): Real estate insights, home buying guides, and market trends.`,
    `- [Events](${baseUrl}/events): Company events, expos, and project milestones.`,
    `- [Careers](${baseUrl}/career): Open career opportunities at Reliant Housing.`,
    `- [Contact](${baseUrl}/contact): Enquiries and site visit scheduling.`,
    `- [Privacy Policy](${baseUrl}/legal/privacy): Privacy policy and data handling practices.`,
    `- [RERA Compliance](${baseUrl}/legal/rera): RERA registration and compliance details.`,
  ];

  lines.push("", "## Projects");
  const validProjects = (projects || []).filter((p): p is NonNullable<typeof p> => Boolean(p?.slug && p?.title));
  if (validProjects.length === 0) {
    lines.push("- No projects available.");
  } else {
    for (const project of validProjects) {
      const slug = encodeURIComponent(String(project.slug).trim());
      const meta = [project.config, project.location, project.status]
        .map((item) => cleanText(item, 80))
        .filter(Boolean)
        .join(" · ");
      const desc = cleanText(project.description, 180);
      const summary = [meta, desc].filter(Boolean).join(" — ");
      lines.push(
        summary
          ? `- [${escapeLabel(project.title)}](${baseUrl}/projects/${slug}): ${summary}`
          : `- [${escapeLabel(project.title)}](${baseUrl}/projects/${slug})`
      );
    }
  }

  lines.push("", "## Blogs");
  const validBlogs = blogs.filter((b) => Boolean(b.slug && b.title));
  if (validBlogs.length === 0) {
    lines.push("- No published blogs available.");
  } else {
    for (const blog of validBlogs) {
      const slug = encodeURIComponent(String(blog.slug).trim());
      const summary = cleanText(blog.excerpt, 180) || cleanText(blog.category, 80);
      lines.push(
        summary
          ? `- [${escapeLabel(blog.title)}](${baseUrl}/blogs/${slug}): ${summary}`
          : `- [${escapeLabel(blog.title)}](${baseUrl}/blogs/${slug})`
      );
    }
  }

  lines.push("");

  // Preserve request reference for future host-aware customization if needed
  void request;

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}

