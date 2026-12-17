import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useParams, Link } from "react-router";
import Lenis from "@studio-freight/lenis";
import { Helmet } from "react-helmet-async";
import CTAButton from "../components/CTAButton";
import { getBlogBySlug, getBlogs } from "../api/api";
import type { Blog } from "../api/api";
import ThankYou from "../components/ThankYou";
import { absoluteImageUrl, canonicalUrl, normalizeKeywords } from "../lib/seo";


const TableOfContents: React.FC<{ content: string | Record<string, any> }> = ({ content }) => {
    const [expanded, setExpanded] = useState(false);

    if (!content) return null;

    let blocks: any[] = [];
    try {
        const parsed = typeof content === "string" ? JSON.parse(content) : content;
        blocks = parsed.blocks || [];
    } catch {
        return null;
    }

    let h2Index = 0;
    const tocItems = blocks
        .filter((block: any) => block.type === "header" && block.data.level === 2)
        .map((block: any) => ({
            id: `heading-${h2Index++}`,
            text: block.data.text.replace(/<[^>]*>?/gm, ''), // strip HTML
        }));

    if (tocItems.length === 0) return null;

    const visibleItems = expanded ? tocItems : tocItems.slice(0, 5);
    const hasMore = tocItems.length > 5;

    return (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 mb-12 shadow-sm">
            <h3 className="font-playfair text-xl sm:text-2xl font-bold text-gray-900 mb-4">Table of Contents</h3>
            
            <div className="relative">
                <ul className="space-y-3 pb-2">
                    {visibleItems.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                            <span className="text-[#DD2A1B] text-xs mt-1.5 opacity-60">■</span>
                            <a 
                                href={`#${item.id}`} 
                                onClick={(e) => {
                                    e.preventDefault();
                                    const el = document.getElementById(item.id);
                                    if (el) {
                                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }
                                }}
                                className="text-gray-600 hover:text-[#DD2A1B] transition-colors leading-relaxed block flex-1"
                            >
                                {item.text}
                            </a>
                        </li>
                    ))}
                </ul>

                {!expanded && hasMore && (
                    <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none" />
                )}
            </div>

            {hasMore && (
                <button 
                    onClick={() => setExpanded(!expanded)} 
                    className="mt-2 text-[#DD2A1B] font-semibold text-sm hover:underline flex items-center gap-1 relative z-10"
                >
                    {expanded ? "Show less" : "Read more"}
                </button>
            )}
        </div>
    );
};

const enhanceEditorLinks = (html: string): string => {
    if (!html || !html.includes("<a")) return html;
    return html.replace(/<a\b([^>]*?)>/gi, (full, attrs: string) => {
        const hrefMatch = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "").trim() : "";
        if (!href || href.startsWith("#")) return full;
        const cleanedAttrs = attrs
            .replace(/\s*\btarget\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
            .replace(/\s*\brel\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
        return `<a${cleanedAttrs} target="_blank" rel="noopener noreferrer">`;
    });
};

const renderEditorContent = (content: string | Record<string, any>): React.ReactNode => {
    if (!content) return null;

    let blocks: any[] = [];
    try {
        const parsed = typeof content === "string" ? JSON.parse(content) : content;
        blocks = parsed.blocks || [];
    } catch {
        return (
            <div className="text-gray-600 leading-relaxed whitespace-pre-wrap">
                {String(content)}
            </div>
        );
    }

    let h2Index = 0;

    return (
        <div className="space-y-5 text-gray-600 leading-relaxed">
            {blocks.map((block: any, i: number) => {
                switch (block.type) {

                    case "header": {
                        const safeLevel = Math.min(6, Math.max(2, Number(block.data.level) || 2));
                        const Tag = `h${safeLevel}` as keyof React.JSX.IntrinsicElements;
                        const sizes: Record<number, string> = {
                            2: "font-playfair text-2xl font-bold text-gray-900 mt-7 mb-2 scroll-mt-20 [&_a]:underline [&_a]:text-blue-600",
                            3: "font-playfair text-xl font-semibold text-gray-800 mt-6 mb-2 [&_a]:underline [&_a]:text-blue-600",
                            4: "font-playfair text-lg font-semibold text-gray-800 mt-5 mb-1 [&_a]:underline [&_a]:text-blue-600",
                        };
                        const isH2 = safeLevel === 2;
                        const id = isH2 ? `heading-${h2Index++}` : undefined;
                        
                        return (
                            <Tag
                                key={i}
                                id={id}
                                className={sizes[safeLevel] || sizes[2]}
                                dangerouslySetInnerHTML={{ __html: enhanceEditorLinks(block.data.text) }}
                            />
                        );
                    }

                    case "paragraph":
                        return (
                            <p
                                key={i}
                                className="text-base text-gray-600 leading-[1.85] tracking-[0.01em] [&_a]:underline [&_a]:text-blue-600 hover:[&_a]:text-blue-700"
                                dangerouslySetInnerHTML={{ __html: enhanceEditorLinks(block.data.text) }}
                            />
                        );

                    case "list": {
                        const isOrdered = block.data.style === "ordered";
                        const ListTag = isOrdered ? "ol" : "ul";
                        const listClass = `pl-6 space-y-1.5 text-gray-600 ${isOrdered ? "list-decimal" : "list-disc"} [&_a]:underline [&_a]:text-blue-600`;

                        const renderItem = (item: any, j: number): React.ReactNode => {
                            const text = typeof item === "string" ? item : (item?.content ?? "");
                            const nested: any[] = typeof item === "object" ? (item?.items ?? []) : [];

                            return (
                                <li key={j} className="leading-relaxed">
                                    <span dangerouslySetInnerHTML={{ __html: enhanceEditorLinks(text) }} />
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
                            <blockquote key={i} className="pl-5 border-l-2 border-[#DD2A1B] my-6 [&_a]:underline [&_a]:text-blue-600">
                                <p
                                    className="text-lg text-gray-500 italic leading-relaxed"
                                    dangerouslySetInnerHTML={{ __html: enhanceEditorLinks(block.data.text) }}
                                />
                                {block.data.caption && (
                                    <cite className="block text-sm text-gray-400 mt-2 not-italic font-medium">
                                        — {block.data.caption}
                                    </cite>
                                )}
                            </blockquote>
                        );

                    case "code":
                        return (
                            <pre
                                key={i}
                                className="bg-gray-950 text-gray-100 rounded-2xl px-5 py-4 text-sm overflow-x-auto leading-relaxed font-mono my-4"
                            >
                                <code>{block.data.code}</code>
                            </pre>
                        );

                    case "delimiter":
                        return (
                            <div key={i} className="flex items-center gap-3 my-8">
                                <div className="flex-1 h-px bg-gray-200" />
                                <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
                                <div className="flex-1 h-px bg-gray-200" />
                            </div>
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
                                                        dangerouslySetInnerHTML={{ __html: enhanceEditorLinks(cell) }}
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
                            <figure key={i} className="my-6">
                                <div className="w-full aspect-[3/2] rounded-2xl overflow-hidden shadow-sm">
                                    <img
                                        src={block.data.file?.url}
                                        alt={block.data.caption ? String(block.data.caption).replace(/<[^>]*>?/gm, '') : ""}
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                {block.data.caption && (
                                    <figcaption className="text-center text-xs text-gray-400 mt-2">
                                        {block.data.caption}
                                    </figcaption>
                                )}
                            </figure>
                        );

                    case "embed":
                        return (
                            <div key={i} className="my-6 rounded-2xl overflow-hidden border border-gray-200">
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
                                    <p className="text-xs text-gray-400 px-4 py-2 border-t border-gray-100">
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

const BlogDetailPage: React.FC<{ initialBlog?: Blog | null }> = ({ initialBlog = null }) => {
    const { slug } = useParams<{ slug: string }>();
    const matchedInitialBlog = initialBlog && initialBlog.slug === slug ? initialBlog : null;

    const [post, setPost] = useState<Blog | null>(matchedInitialBlog);
    const [allPosts, setAllPosts] = useState<Blog[]>([]);
    const [loadingPost, setLoadingPost] = useState(!matchedInitialBlog);

    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const submittingCommentRef = useRef(false);

    /* ================= FETCH SINGLE BLOG ================= */
    useEffect(() => {
        if (initialBlog && initialBlog.slug === slug) {
            setPost(initialBlog);
            setLoadingPost(false);
        }
        const fetchPost = async () => {
            try {
                if (!initialBlog || initialBlog.slug !== slug) {
                    setLoadingPost(true);
                }
                if (!slug) return;
                
                window.scrollTo(0, 0); // Scroll to top when slug changes

                const res = await getBlogBySlug(slug);
                setPost(res.data.data);
            } catch (error) {
                console.error("Error fetching blog:", error);
            } finally {
                setLoadingPost(false);
            }
        };

        fetchPost();
    }, [slug, initialBlog]);

    /* ================= FETCH ALL BLOGS (FOR PREV/NEXT) ================= */
    useEffect(() => {
        const fetchAll = async () => {
            try {
                const res = await getBlogs({ page: 1, limit: 100 });
                setAllPosts(res.data.data);
            } catch (error) {
                console.error("Error fetching blogs:", error);
            }
        };

        fetchAll();
    }, []);

    /* ================= LENIS ================= */
    useEffect(() => {
        const lenis = new Lenis({
            duration: 1.2,
            smoothWheel: true,
        });

        function raf(time: number) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }

        requestAnimationFrame(raf);

        return () => {
            lenis.destroy();
        };
    }, []);

    /* ================= PREV / NEXT ================= */
    const postIndex = allPosts.findIndex((p) => p.slug === slug);
    const prevPost = allPosts[postIndex - 1];
    const nextPost = allPosts[postIndex + 1];

    /* ================= FORM SUBMIT ================= */
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (submittingCommentRef.current) return;
        submittingCommentRef.current = true;
        setLoading(true);
        setSuccess(false);

        const formData = new FormData(e.currentTarget);

        try {
            const response = await fetch("https://formspree.io/f/xoqgkzbn", {
                method: "POST",
                body: formData,
                headers: { Accept: "application/json" },
            });

            if (response.ok) {
                setSuccess(true);
                e.currentTarget.reset();
            }
        } catch (error) {
            console.error("Form submission error:", error);
        }

        submittingCommentRef.current = false;
        setLoading(false);
    };

    /* ================= LOADING ================= */
    if (loadingPost) {
        return (
            <div className="min-h-screen flex items-center justify-center text-lg">
                Loading post...
            </div>
        );
    }

    if (!post) {
        return (
            <div className="min-h-screen flex items-center justify-center text-lg">
                Post not found
            </div>
        );
    }

    const blogMetaKeywords = normalizeKeywords(post.tags);

    return (
        <div className="bg-[#f6f3ef] font-inter text-gray-800 overflow-x-hidden">
            <Helmet>
                <title>{post.metaTitle || post.title}</title>
                <meta name="description" content={post.metaDescription || post.excerpt || post.title} />
                {blogMetaKeywords && <meta name="keywords" content={blogMetaKeywords} />}
                <meta property="og:title" content={post.title} />
                <meta property="og:description" content={post.metaDescription || post.excerpt || post.title} />
                <meta property="og:image" content={absoluteImageUrl(post.coverImage)} />
                <meta property="og:image:alt" content={post.coverImageAlt || post.title} />
                <meta property="og:url" content={canonicalUrl(`/blogs/${post.slug}`)} />
            </Helmet>

            {/* ================= HERO ================= */}
            <section className="relative h-[420px] sm:h-[480px] lg:h-[500px] flex items-center overflow-hidden">
                <motion.div
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 2, ease: "easeOut" }}
                    style={{ backgroundImage: `url(${post.coverImage})` }}
                    className="absolute inset-0 bg-cover bg-center"
                    role="img"
                    aria-label={post.coverImageAlt || post.title}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-black/20" />
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 md:px-10 lg:px-20">

                    {/* Breadcrumb */}
                    <motion.p
                        initial={{ y: 30, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 1 }}
                        className="text-white text-sm tracking-[3px] ml-2 uppercase font-medium flex items-center gap-3 mt-5"
                    >
                        <span>HOME • BLOG</span>
                    </motion.p>

                    {/* Heading */}
                    <motion.p
                        initial={{ y: 60, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 1.4, ease: "easeOut" }}
                        className="text-white text-5xl lg:text-7xl font-light leading-tight -mt-2"
                    >
                        Our blog
                    </motion.p>
                </div>
            </section>

            {/* ================= CONTENT ================= */}
            <div className="bg-white rounded-t-[15px] md:rounded-t-[30px] -mt-10 relative z-10 pb-20">

                <article className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-15">

                    {/* Meta */}
                    <div className="flex justify-center gap-8 items-center text-xs sm:text-sm text-gray-400 mb-6">
                        <span className="px-4 py-1 bg-gray-200 rounded-full text-gray-600">
                            By Admin
                        </span>
                        <span>{new Date(post.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</span>
                    </div>

                    {/* Title */}
                    <h1 className="font-playfair text-3xl sm:text-4xl lg:text-5xl text-[#DD2A1B] leading-tight mb-10 text-center">
                        {post.title}
                    </h1>

                    {/* Featured Image */}
                    <div className="w-full aspect-[3/2] rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.06)] mb-12">
                        <img
                            src={post.coverImage}
                            loading="lazy"
                            alt={post.coverImageAlt || post.title}
                            className="w-full h-full object-cover"
                        />
                    </div>

                    {/* TLDR Summary */}
                    {post.tldr && (
                        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-6 sm:p-8 mb-12">
                            <h3 className="font-playfair text-xl sm:text-2xl font-bold text-amber-900 mb-3">TL;DR Quick Summary</h3>
                            <p className="text-amber-800/90 leading-relaxed text-sm sm:text-base">
                                {post.tldr}
                            </p>
                        </div>
                    )}

                    {/* Table of Contents */}
                    <TableOfContents content={post.content} />

                    {/* EditorJS Content */}
                    <div>
                        {renderEditorContent(post.content)}
                    </div>

                    {/* ================= FAQ SECTION ================= */}
                    {Array.isArray(post?.faqs) && post.faqs.length > 0 && (
                        <section className="mt-14 border-t border-gray-200 pt-10">
                            <div className="text-center mb-8">
                                <p className="text-xs tracking-[3px] text-[#DD2A1B] uppercase font-semibold mb-2">
                                    FAQs
                                </p>
                                <h2 className="font-playfair text-3xl sm:text-4xl text-gray-900">
                                    Frequently Asked Questions
                                </h2>
                            </div>

                            <div className="space-y-4">
                                {post.faqs.map((faq, index) => (
                                    <details
                                        key={index}
                                        className="group bg-[#f6f3ef] rounded-2xl px-5 sm:px-6 py-4 border border-gray-100"
                                    >
                                        <summary className="cursor-pointer list-none flex items-center justify-between gap-4">
                                            <span className="font-medium text-gray-900 text-base sm:text-lg">
                                                {faq.question}
                                            </span>
                                            <span className="text-[#DD2A1B] text-2xl leading-none shrink-0 group-open:rotate-45 transition-transform duration-200">
                                                +
                                            </span>
                                        </summary>
                                        <p className="text-gray-600 leading-relaxed mt-4 pr-8">
                                            {faq.answer}
                                        </p>
                                    </details>
                                ))}
                            </div>
                        </section>
                    )}

                </article>

                {/* ================= POST NAVIGATION ================= */}
                <div className="max-w-4xl mx-auto px-4 sm:px-6 border-t border-gray-200 pt-4">

                    <div className="grid grid-cols-2 gap-6 sm:gap-10 mb-16 items-start">

                        {prevPost && (
                            <div className="pr-4">
                                <p className="text-xs sm:text-sm tracking-wide text-gray-500 mb-3 sm:mb-4">
                                    ← PREVIOUS POST
                                </p>
                                <Link to={`/blogs/${prevPost.slug}`}>
                                    <h3 className="font-playfair text-lg sm:text-2xl leading-snug text-gray-800 hover:underline cursor-pointer">
                                        {prevPost.title}
                                    </h3>
                                </Link>
                            </div>
                        )}

                        {nextPost && (
                            <div className="text-right pl-4">
                                <p className="text-xs sm:text-sm tracking-wide text-gray-500 mb-3 sm:mb-4">
                                    NEXT POST →
                                </p>
                                <Link to={`/blogs/${nextPost.slug}`}>
                                    <h3 className="font-playfair text-lg sm:text-2xl leading-snug text-gray-800 hover:underline cursor-pointer">
                                        {nextPost.title}
                                    </h3>
                                </Link>
                            </div>
                        )}

                    </div>

                    {/* ================= RECOMMENDED BLOGS ================= */}
                    {allPosts.length > 1 && (
                        <div className="mb-16 border-t border-gray-200 pt-12">
                            <h2 className="font-playfair text-3xl mb-8 text-center sm:text-left">
                                Recommended for You
                            </h2>
                            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-8">
                                {allPosts
                                    .filter((p) => p.slug !== slug)
                                    .slice(0, 3)
                                    .map((recommendedPost) => (
                                        <Link key={recommendedPost._id} to={`/blogs/${recommendedPost.slug}`} className="group block">
                                            <div className="aspect-[4/3] rounded-2xl overflow-hidden mb-4 shadow-sm">
                                                <img
                                                    src={recommendedPost.coverImage}
                                                    alt={recommendedPost.coverImageAlt || recommendedPost.title}
                                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                    loading="lazy"
                                                />
                                            </div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="text-[10px] sm:text-xs px-3 py-1 bg-gray-100 rounded-full text-gray-600 uppercase tracking-wide">
                                                    {recommendedPost.category || "Real Estate"}
                                                </span>
                                                <span className="text-xs text-gray-400">
                                                    {new Date(recommendedPost.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <h3 className="font-playfair text-lg sm:text-xl text-gray-900 group-hover:text-[#DD2A1B] transition-colors line-clamp-2">
                                                {recommendedPost.title}
                                            </h3>
                                        </Link>
                                    ))}
                            </div>
                        </div>
                    )}

                    {/* ================= COMMENT FORM ================= */}
                    <div>
                        {success ? (
                            <ThankYou onReset={() => setSuccess(false)} />
                        ) : (
                            <>
                                <h2 className="font-playfair text-3xl mb-4">
                                    Leave a Reply
                                </h2>

                                <p className="text-gray-500 mb-8">
                                    Your email address will not be published. Required fields are marked *
                                </p>

                                <form onSubmit={handleSubmit} className="space-y-6">

                                    <textarea
                                        name="comment"
                                        required
                                        placeholder="Comment"
                                        className="w-full bg-gray-100 rounded-2xl p-6 h-40 resize-none focus:outline-none"
                                    />

                                    <div className="grid md:grid-cols-3 gap-6">
                                        <input
                                            type="text"
                                            name="name"
                                            required
                                            placeholder="Your Name*"
                                            className="bg-gray-100 rounded-full px-6 py-4 focus:outline-none"
                                        />
                                        <input
                                            type="email"
                                            name="email"
                                            required
                                            placeholder="Email Address*"
                                            className="bg-gray-100 rounded-full px-6 py-4 focus:outline-none"
                                        />
                                        <input
                                            type="text"
                                            name="website"
                                            placeholder="Your Website"
                                            className="bg-gray-100 rounded-full px-6 py-4 focus:outline-none"
                                        />
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <input type="checkbox" name="saveInfo" className="w-4 h-4" />
                                        <p className="text-sm text-gray-500">
                                            Save my name, email, and website in this browser for the next time I comment
                                        </p>
                                    </div>

                                    <CTAButton
                                        text={loading ? "SENDING..." : "POST COMMENT"}
                                        buttonBg="#f3f4f6"
                                        arrowBg="#dc2626"
                                        textColor="#000000"
                                        disabled={loading}
                                    />

                                </form>
                            </>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default BlogDetailPage;
