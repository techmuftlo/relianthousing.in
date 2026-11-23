import { useEffect, useState } from "react";
import BlogCard, { type BlogPost } from "./BlogCard";
import "./styles/ArticleSection.css";
import PillContainer from "./PillContainer";
import { getBlogs } from "../api/api";

export default function ArticlesSection() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const res = await getBlogs({
          page: 1,
          limit: 3,
          status: "published"
        });

        const formattedPosts: BlogPost[] = res.data.data.map((blog: any) => ({
          id: blog._id,
          title: blog.title,
          image: blog.coverImage,
          date: new Date(blog.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          category: blog.category || "BLOG",
          href: `/blogs/${blog.slug}`,
        }));

        setPosts(formattedPosts);
      } catch (error) {
        console.error("Error fetching blogs:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBlogs();
  }, []);

  return (
    <section className="articles-section">
      <div className="articles-header">
        <div>
          <PillContainer text="ARTICLES & INSIGHTS" />
          <h2 className="articles-title">
            Discover inspiration and trends
          </h2>
        </div>
      </div>

      <div className="articles-grid">
        {loading ? (
          <p>Loading articles...</p>
        ) : (
          posts.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))
        )}
      </div>
    </section>
  );
}