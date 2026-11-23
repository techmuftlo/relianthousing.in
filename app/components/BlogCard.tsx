export interface BlogPost {
  id: string;
  title: string;
  image: string;
  date: string;
  category: string;
  href: string;
}

interface BlogCardProps {
  post: BlogPost;
}

// import { Link } from "react-router";
import "./styles/BlogCard.css";

export default function BlogCard({ post }: BlogCardProps) {
  return (
    <article className="blog-card">
      <div className="blog-image">
        <img src={post.image} alt={post.title} loading="lazy" />
      </div>
      {/* Updated Meta Row */}
      <div className="blog-meta">
        <span className="blog-author">By Admin</span>
        <span className="meta-line" />
        <span className="blog-date">{post.date}</span>
      </div>

      <h3 className="blog-title">{post.title}</h3>
    </article>

    // <Link to={post.href}>
    //   <article className="blog-card">
    //     <div className="blog-image">
    //       <img src={post.image} alt={post.title} />
    //     </div>

    //     {/* Updated Meta Row */}
    //     <div className="blog-meta">
    //       <span className="blog-author">By Admin</span>
    //       <span className="meta-line" />
    //       <span className="blog-date">{post.date}</span>
    //     </div>

    //     <h3 className="blog-title">{post.title}</h3>
    //   </article>
    // </Link>
  );
}
