import React, { useEffect, useState } from "react";
import { getBlogBySlug } from "../../api/api";
import { useParams, useNavigate } from "react-router";
import type { Blog } from "../../api/api";
import {
  Tag,
  FolderOpen,
  Clock,
  User,
  ArrowLeft,
  Calendar,
  Eye,
  AlertCircle,
} from "lucide-react";

/* ─────────────────────────────────────────
   Helpers
───────────────────────────────────────── */
const formatDate = (dateStr?: string) => {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

/* ─────────────────────────────────────────
   Skeleton
───────────────────────────────────────── */
const Skeleton = () => (
  <div
    style={{ fontFamily: "'DM Sans', sans-serif" }}
    className="min-h-screen bg-[#f9f9f9]"
  >
    <div className="w-full h-56 sm:h-72 bg-zinc-200 animate-pulse" />
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 animate-pulse">
      <div className="flex gap-2 mb-5">
        <div className="h-6 w-20 bg-zinc-200 rounded-full" />
        <div className="h-6 w-24 bg-zinc-200 rounded-full" />
      </div>
      <div className="h-8 bg-zinc-200 rounded-xl w-4/5 mb-3" />
      <div className="h-8 bg-zinc-200 rounded-xl w-3/5 mb-6" />
      <div className="h-4 bg-zinc-200 rounded-full w-full mb-2" />
      <div className="h-4 bg-zinc-200 rounded-full w-11/12 mb-2" />
      <div className="h-4 bg-zinc-200 rounded-full w-4/5 mb-10" />
      <div className="space-y-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-4 bg-zinc-200 rounded-full" style={{ width: `${85 + Math.random() * 15}%` }} />
        ))}
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Error State
───────────────────────────────────────── */
const ErrorState: React.FC<{ message: string; onBack: () => void }> = ({ message, onBack }) => (
  <div
    style={{ fontFamily: "'DM Sans', sans-serif" }}
    className="min-h-screen bg-[#f9f9f9] flex items-center justify-center p-6"
  >
    <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-10 text-center max-w-sm w-full">
      <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
        <AlertCircle size={24} className="text-[#DD2A1B]" />
      </div>
      <p className="text-[#0f0f0f] font-bold text-base mb-1">Post not found</p>
      <p className="text-zinc-400 text-sm mb-6">{message || "This post may have been moved or deleted."}</p>
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all"
      >
        <ArrowLeft size={14} />
        Go back
      </button>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Editor Content Renderer
───────────────────────────────────────── */
const renderEditorContent = (content: string | Record<string, any>): React.ReactNode => {
  if (!content) return null;

  let blocks: any[] = [];
  try {
    const parsed = typeof content === "string" ? JSON.parse(content) : content;
    blocks = parsed.blocks || [];
  } catch {
    return (
      <div className="text-zinc-600 leading-relaxed whitespace-pre-wrap">
        {String(content)}
      </div>
    );
  }

  return (
    <div className="space-y-5 text-zinc-600 leading-relaxed">
      {blocks.map((block: any, i: number) => {
        switch (block.type) {

          case "header": {
            const Tag = `h${block.data.level}` as keyof React.JSX.IntrinsicElements;
            const sizes: Record<number, string> = {
              1: "text-3xl font-bold text-[#0f0f0f] mt-8 mb-3",
              2: "text-2xl font-bold text-[#0f0f0f] mt-7 mb-2",
              3: "text-xl font-semibold text-zinc-800 mt-6 mb-2",
              4: "text-lg font-semibold text-zinc-800 mt-5 mb-1",
            };
            return (
              <Tag
                key={i}
                className={sizes[block.data.level] || sizes[2]}
                dangerouslySetInnerHTML={{ __html: block.data.text }}
              />
            );
          }

          case "paragraph":
            return (
              <p
                key={i}
                className="text-base text-zinc-600 leading-[1.85] tracking-[0.01em]"
                dangerouslySetInnerHTML={{ __html: block.data.text }}
              />
            );

          case "list": {
            const isOrdered = block.data.style === "ordered";
            const ListTag = isOrdered ? "ol" : "ul";
            const listClass = `pl-6 space-y-1.5 text-zinc-600 ${isOrdered ? "list-decimal" : "list-disc"}`;

            const renderItem = (item: any, j: number): React.ReactNode => {
              const text = typeof item === "string" ? item : (item?.content ?? "");
              const nested: any[] = typeof item === "object" ? (item?.items ?? []) : [];

              return (
                <li key={j} className="leading-relaxed">
                  <span dangerouslySetInnerHTML={{ __html: text }} />
                  {nested.length > 0 && (
                    <ListTag className={`${listClass} mt-1`}>
                      {nested.map((n: any, k: number) => renderItem(n, k))}
                    </ListTag>
                  )}
                </li>
              );
            };

            return (
              <ListTag key={i} className={listClass}>
                {block.data.items.map((item: any, j: number) => renderItem(item, j))}
              </ListTag>
            );
          }

          case "quote":
            return (
              <blockquote key={i} className="pl-5 border-l-2 border-[#DD2A1B] my-6">
                <p
                  className="text-lg text-zinc-500 italic leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: block.data.text }}
                />
                {block.data.caption && (
                  <cite className="block text-sm text-zinc-400 mt-2 not-italic font-medium">
                    — {block.data.caption}
                  </cite>
                )}
              </blockquote>
            );

          case "table":
            return (
              <div key={i} className="my-6 overflow-x-auto">
                <table className="w-full border-collapse border border-gray-200 text-sm">
                  <tbody>
                    {block.data.content.map((row: string[], rowIndex: number) => (
                      <tr key={rowIndex}>
                        {row.map((cell: string, cellIndex: number) => (
                          <td
                            key={cellIndex}
                            className="border border-gray-200 px-4 py-3 text-gray-600"
                            dangerouslySetInnerHTML={{ __html: cell }}
                          />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case "image":
            return (
              <figure
                key={i}
                className={`my-8 ${block.data.stretched
                  ? "w-full max-w-none"
                  : "max-w-3xl mx-auto"
                  }`}
              >
                <img
                  src={block.data.file?.url}
                  alt={block.data.caption ? String(block.data.caption).replace(/<[^>]*>?/gm, '') : ""}
                  className={`rounded-2xl object-cover shadow-sm ${block.data.stretched
                    ? "w-full h-auto"
                    : "w-full h-auto"
                    }`}
                />

                {block.data.caption && (
                  <figcaption className="text-center text-xs text-gray-400 mt-2">
                    {block.data.caption}
                  </figcaption>
                )}
              </figure>
            );

          case "code":
            return (
              <pre
                key={i}
                className="bg-zinc-950 text-zinc-100 rounded-xl px-5 py-4 text-sm overflow-x-auto leading-relaxed font-mono my-4"
              >
                <code>{block.data.code}</code>
              </pre>
            );

          case "delimiter":
            return (
              <div key={i} className="flex items-center gap-3 my-8">
                <div className="flex-1 h-px bg-zinc-200" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
                <div className="flex-1 h-px bg-zinc-200" />
              </div>
            );

          case "image":
            return (
              <figure key={i} className="my-6">
                <img
                  src={block.data.file?.url}
                  alt={block.data.caption ? String(block.data.caption).replace(/<[^>]*>?/gm, '') : ""}
                  className={`w-full rounded-xl object-cover ${block.data.withBorder ? "border border-zinc-200" : ""
                    } ${block.data.stretched ? "max-w-none" : "max-w-full"}`}
                />
                {block.data.caption && (
                  <figcaption className="text-center text-xs text-zinc-400 mt-2">
                    {block.data.caption}
                  </figcaption>
                )}
              </figure>
            );

          case "embed":
            return (
              <div key={i} className="my-6 rounded-xl overflow-hidden border border-zinc-200">
                <iframe
                  src={block.data.embed}
                  width="100%"
                  height={block.data.height || 320}
                  className="block"
                  frameBorder="0"
                  allowFullScreen
                  title={block.data.caption || "Embedded content"}
                />
                {block.data.caption && (
                  <p className="text-xs text-zinc-400 px-4 py-2 border-t border-zinc-100">
                    {block.data.caption}
                  </p>
                )}
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
};

/* ─────────────────────────────────────────
   Main Component
───────────────────────────────────────── */
const BlogView: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        setLoading(true);
        const res = await getBlogBySlug(slug);
        setPost(res.data.data);
      } catch {
        setError("Failed to load this post.");
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) return <Skeleton />;
  if (error || !post) return <ErrorState message={error || "Blog not found"} onBack={() => navigate(-1)} />;

  const date = formatDate((post as any).createdAt);

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f9f9f9] mt-12 md:mt-0">

      {/* ── Sticky nav bar ── */}
      <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button className="flex items-center gap-2 text-black hover:text-black text-sm font-medium transition-colors">
            Preview
          </button>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${post.status === "published"
              ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
              : "bg-zinc-100 text-zinc-500 border border-zinc-200"
              }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${post.status === "published" ? "bg-emerald-400" : "bg-zinc-400"}`} />
            {post.status === "published" ? "Published" : "Draft"}
          </span>
        </div>
      </div>

      {/* ── Hero image ── */}
      {post.coverImage && (
        <div className="relative w-full h-52 sm:h-80 overflow-hidden">
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#f9f9f9] via-[#f9f9f9]/20 to-transparent" />
        </div>
      )}

      {/* ── Article ── */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-24">

        {/* Meta chips row */}
        <div className="flex flex-wrap items-center gap-2 mt-8 mb-5">
          {post.category && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-white border border-zinc-200 rounded-lg px-2.5 py-1 shadow-sm">
              <FolderOpen size={11} className="text-[#DD2A1B]" />
              {post.category}
            </span>
          )}
          {post.author && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-white border border-zinc-200 rounded-lg px-2.5 py-1 shadow-sm">
              <User size={11} className="text-zinc-400" />
              {post.author}
            </span>
          )}
          {post.readingTime ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-white border border-zinc-200 rounded-lg px-2.5 py-1 shadow-sm">
              <Clock size={11} className="text-zinc-400" />
              {post.readingTime} min read
            </span>
          ) : null}
          {date && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-white border border-zinc-200 rounded-lg px-2.5 py-1 shadow-sm">
              <Calendar size={11} className="text-zinc-400" />
              {date}
            </span>
          )}
          {(post as any).views != null && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 bg-white border border-zinc-200 rounded-lg px-2.5 py-1 shadow-sm">
              <Eye size={11} className="text-zinc-400" />
              {(post as any).views.toLocaleString()} views
            </span>
          )}
        </div>

        {/* Title */}
        <h1
          style={{ fontFamily: "'Playfair Display', serif" }}
          className="text-3xl sm:text-4xl font-bold text-[#0f0f0f] tracking-tight leading-tight mb-5"
        >
          {post.title}
        </h1>

        {/* Excerpt */}
        {post.excerpt && (
          <p className="text-base sm:text-lg text-zinc-500 leading-relaxed mb-6 pl-4 border-l-2 border-[#DD2A1B]">
            {post.excerpt}
          </p>
        )}

        {/* Tags */}
        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap mb-8">
            <Tag size={12} className="text-zinc-400 flex-shrink-0" />
            {post.tags.map((tag: string) => (
              <span
                key={tag}
                className="px-2.5 py-1 bg-white border border-zinc-200 rounded-lg text-xs text-zinc-500 font-medium shadow-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3 mb-10">
          <div className="flex-1 h-px bg-zinc-200" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
          <div className="flex-1 h-px bg-zinc-200" />
        </div>

        {/* Body content */}
        <div data-color-mode="light">
          <div>
            {renderEditorContent(post.content as any)}
          </div>
        </div>

        {/* ── FAQ Section ── */}
        {Array.isArray(post.faqs) && post.faqs.length > 0 && (
          <section className="mt-14 border-t border-zinc-200 pt-10">
            <div className="text-center mb-8">
              <p className="text-xs tracking-[3px] text-[#DD2A1B] uppercase font-semibold mb-2">
                FAQs
              </p>
              <h2
                style={{ fontFamily: "'Playfair Display', serif" }}
                className="text-3xl sm:text-4xl font-bold text-[#0f0f0f]"
              >
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {post.faqs.map((faq: { question: string; answer: string }, index: number) => (
                <details
                  key={index}
                  className="group bg-white border border-zinc-200 rounded-2xl px-5 sm:px-6 py-4 shadow-sm"
                >
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-4">
                    <span className="font-semibold text-[#0f0f0f] text-base sm:text-lg">
                      {faq.question}
                    </span>
                    <span className="text-[#DD2A1B] text-2xl leading-none shrink-0 group-open:rotate-45 transition-transform duration-200">
                      +
                    </span>
                  </summary>
                  <p className="text-zinc-500 leading-relaxed mt-4 pr-8 text-sm sm:text-base">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <div className="mt-16 pt-8 border-t border-zinc-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            {post.author && (
              <p className="text-sm text-zinc-400">
                Written by <span className="font-semibold text-zinc-700">{post.author}</span>
              </p>
            )}
            {date && <p className="text-xs text-zinc-400 mt-0.5">{date}</p>}
          </div>

          {post.tags && post.tags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {post.tags.slice(0, 4).map((tag: string) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 bg-zinc-100 border border-zinc-200 rounded-lg text-xs text-zinc-500"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BlogView;