import type { Route } from "./+types/blogs";
import BlogPage from "../pages/Blogs";
import { getBlogs } from "../lib/db.server";

export const meta: Route.MetaFunction = () => [
  { title: "Real Estate Blogs & Property Insights | Reliant Housing" },
  {
    name: "description",
    content:
      "Read expert articles, buying guides, market trends, and real estate investment tips for Jaipur property buyers.",
  },
  { property: "og:title", content: "Real Estate Blogs & Articles | Reliant Housing" },
  { property: "og:url", content: "https://relianthousing.in/blogs" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page")) || 1;
  const limit = Number(url.searchParams.get("limit")) || 9;
  const search = url.searchParams.get("search") || "";
  const category = url.searchParams.get("category") || "";

  const blogs = await getBlogs({ page, limit, search, category, status: "published" });
  return { blogs };
}

export default function Blogs() {
  return <BlogPage />;
}

