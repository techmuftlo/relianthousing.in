import type { Route } from "./+types/blog-dispatcher";
import { useParams } from "react-router";
import BlogPage from "../pages/Blogs";
import BlogDetailPage from "../pages/BlogsDetails";
import { getBlogBySlug, getBlogs } from "../lib/db.server";

export const meta: Route.MetaFunction = ({ loaderData, params }) => {
  if (params.slug && /^\d+$/.test(params.slug)) {
    return [
      { title: `Real Estate Blogs - Page ${params.slug} | Reliant Housing` },
      { name: "description", content: "Explore the latest real estate news and guides in Jaipur." },
    ];
  }

  const blog = loaderData?.blog;
  const title = blog?.metaTitle || blog?.title || "Blog Post | Reliant Housing";
  const description =
    blog?.metaDescription ||
    blog?.excerpt ||
    "Read the latest property buying insights from Reliant Housing.";
  const coverImage = blog?.coverImage || "https://relianthousing.in/favicon.png";
  const url = `https://relianthousing.in/blogs/${params.slug}`;

  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:image", content: coverImage },
    { property: "og:url", content: url },
    { property: "og:type", content: "article" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: coverImage },
  ];
};

export async function loader({ params }: Route.LoaderArgs) {
  const slug = params.slug || "";
  if (/^\d+$/.test(slug)) {
    const pageNum = parseInt(slug, 10) || 1;
    const blogs = await getBlogs({ page: pageNum, limit: 9, status: "published" });
    return { isListPage: true, blogs, blog: null };
  }

  const blog = await getBlogBySlug(slug, true);
  return { isListPage: false, blog, blogs: null };
}

export default function BlogRouteDispatcher() {
  const { slug } = useParams();
  if (slug && /^\d+$/.test(slug)) {
    return <BlogPage />;
  }
  return <BlogDetailPage />;
}

