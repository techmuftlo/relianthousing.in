import type { Route } from "./+types/blogs";
import BlogPage from "../pages/Blogs";
import { getBlogs } from "../lib/db.server";
import { socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = ({ loaderData }) => {
  const page = loaderData?.blogs?.page || 1;
  const path = page > 1 ? `/blogs/${page}` : "/blogs";
  return socialMeta({
    title:
      page === 1
        ? "Real Estate Blog by Reliant Housing | Property News & Insights"
        : `Real Estate Blog - Page ${page} | Reliant Housing`,
    description:
      "Read expert articles, buying guides, market trends, and real estate investment tips for Jaipur property buyers.",
    path,
    image: "/images/blog.png",
  });
};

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

