import type { Route } from "./+types/blog-dispatcher";
import { useParams } from "react-router";
import BlogPage from "../pages/Blogs";
import BlogDetailPage from "../pages/BlogsDetails";
import { getBlogBySlug, getBlogs } from "../lib/db.server";
import { blogPostingSchemaMeta, faqSchemaMeta, socialMeta } from "../lib/seo";

export const meta: Route.MetaFunction = ({ loaderData, params }) => {
  if (params.slug && /^\d+$/.test(params.slug)) {
    const pageNum = parseInt(params.slug, 10) || 1;
    const path = pageNum === 1 ? "/blogs" : `/blogs/${pageNum}`;
    return socialMeta({
      title:
        pageNum === 1
          ? "Real Estate Blog by Reliant Housing | Property News & Insights"
          : `Real Estate Blog - Page ${pageNum} | Reliant Housing`,
      description: "Explore the latest real estate news and guides in Jaipur.",
      path,
      image: "/images/blog.png",
    });
  }

  const blog = loaderData?.blog;
  const title = blog?.metaTitle || blog?.title || "Blog Post | Reliant Housing";
  const description =
    blog?.metaDescription ||
    blog?.excerpt ||
    "Read the latest property buying insights from Reliant Housing.";
  const path = `/blogs/${blog?.slug || params.slug || ""}`;

  return [
    ...socialMeta({
      title,
      description,
      path,
      image: blog?.coverImage || "/images/blog.png",
      type: "article",
      keywords: blog?.tags,
    }),
    ...blogPostingSchemaMeta(blog, path),
    ...faqSchemaMeta(blog?.faqs),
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

export default function BlogRouteDispatcher({ loaderData }: Route.ComponentProps) {
  const { slug } = useParams();
  if (slug && /^\d+$/.test(slug)) {
    return <BlogPage />;
  }
  return <BlogDetailPage initialBlog={loaderData?.blog as any} />;
}

