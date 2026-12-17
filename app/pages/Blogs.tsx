import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  Link,
  useParams,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router";
import Lenis from "@studio-freight/lenis";
import { Helmet } from "react-helmet-async";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search as SearchIcon,
  RotateCcw,
} from "lucide-react";
// @ts-ignore
import { getBlogs } from "../api/api";

const BLOGS_PER_PAGE = 20;

interface Blog {
  _id: string;
  title: string;
  excerpt: string;
  coverImage: string;
  coverImageAlt?: string;
  category: string;
  createdAt: string;
  slug: string;
}

const BlogPage: React.FC = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Helper to extract page number from route (/blogs/1, /blogs/2) or fallback to ?page
  const getPageFromRoute = (): number => {
    if (slug && /^\d+$/.test(slug)) {
      const parsed = parseInt(slug, 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    const fromQuery = parseInt(searchParams.get("page") || "1", 10);
    return !isNaN(fromQuery) && fromQuery > 0 ? fromQuery : 1;
  };

  const [currentPage, setCurrentPage] = useState<number>(getPageFromRoute);
  const [activeFilter, setActiveFilter] = useState("All Post");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [allPosts, setAllPosts] = useState<Blog[]>([]);
  const [recentPosts, setRecentPosts] = useState<Blog[]>([]);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalBlogs, setTotalBlogs] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const blogSectionRef = useRef<HTMLDivElement>(null);

  // Sync state if URL route / parameter changes
  useEffect(() => {
    const page = getPageFromRoute();
    if (page !== currentPage) {
      setCurrentPage(page);
    }
  }, [slug, searchParams]);

  // Debounce search input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch recent posts once for the sidebar
  useEffect(() => {
    const fetchRecentPosts = async () => {
      try {
        const res = await getBlogs({
          page: 1,
          limit: 3,
          status: "published",
        });
        if (res.data?.data) {
          setRecentPosts(res.data.data);
        }
      } catch (err) {
        console.error("Error fetching recent blogs:", err);
      }
    };
    fetchRecentPosts();
  }, []);

  /* ================= FETCH BLOGS (Paginated 20 per page) ================= */
  useEffect(() => {
    let isCancelled = false;

    const fetchBlogs = async () => {
      try {
        setLoading(true);
        const res = await getBlogs({
          page: currentPage,
          limit: BLOGS_PER_PAGE,
          category: activeFilter === "All Post" ? undefined : activeFilter,
          search: debouncedSearch || undefined,
          status: "published",
        });

        if (isCancelled) return;

        const blogs: Blog[] = res.data?.data || [];
        const total: number = res.data?.totalBlogs ?? blogs.length;
        const pages: number =
          res.data?.totalPages ?? Math.max(1, Math.ceil(total / BLOGS_PER_PAGE));

        setAllPosts(blogs);
        setTotalBlogs(total);
        setTotalPages(pages);

        // If currentPage is out of bounds due to a filter change, clamp it
        if (currentPage > pages && pages > 0) {
          handlePageChange(pages, false);
        }
      } catch (error) {
        if (!isCancelled) {
          console.error("Error fetching blogs:", error);
          setAllPosts([]);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchBlogs();

    return () => {
      isCancelled = true;
    };
  }, [activeFilter, debouncedSearch, currentPage]);

  /* ================= LENIS SMOOTH SCROLL ================= */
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

  /* ================= URL HELPER ================= */
  const getPageLink = (pageNumber: number): string => {
    const query = location.search || "";
    return `/blogs/${pageNumber}${query}`;
  };

  /* ================= PAGE CHANGE HANDLER ================= */
  const handlePageChange = (newPage: number, shouldScroll = true) => {
    if (newPage < 1 || (totalPages > 0 && newPage > totalPages)) return;

    setCurrentPage(newPage);
    navigate(getPageLink(newPage));

    if (shouldScroll && blogSectionRef.current) {
      const topOffset =
        blogSectionRef.current.getBoundingClientRect().top +
        window.scrollY -
        90;
      window.scrollTo({
        top: Math.max(0, topOffset),
        behavior: "smooth",
      });
    }
  };

  /* ================= FILTER / SEARCH CHANGE ================= */
  const handleFilterChange = (filter: string) => {
    if (filter === activeFilter) return;
    setActiveFilter(filter);
    setCurrentPage(1);
    navigate(getPageLink(1));
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    if (currentPage !== 1) {
      setCurrentPage(1);
      navigate(getPageLink(1));
    }
  };

  const handleResetFilters = () => {
    setActiveFilter("All Post");
    setSearch("");
    setDebouncedSearch("");
    setCurrentPage(1);
    navigate("/blogs/1");
    if (blogSectionRef.current) {
      const topOffset =
        blogSectionRef.current.getBoundingClientRect().top +
        window.scrollY -
        90;
      window.scrollTo({
        top: Math.max(0, topOffset),
        behavior: "smooth",
      });
    }
  };

  /* ================= HELPER FOR PAGINATION RANGE ================= */
  const getPaginationItems = (
    current: number,
    total: number
  ): (number | string)[] => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 3) {
      return [1, 2, 3, 4, "...", total];
    }

    if (current >= total - 2) {
      return [1, "...", total - 3, total - 2, total - 1, total];
    }

    return [1, "...", current - 1, current, current + 1, "...", total];
  };

  const startRecord =
    totalBlogs === 0 ? 0 : (currentPage - 1) * BLOGS_PER_PAGE + 1;
  const endRecord = Math.min(currentPage * BLOGS_PER_PAGE, totalBlogs);

  const canonicalUrl =
    currentPage === 1
      ? "https://www.relianthousing.in/blogs"
      : `https://www.relianthousing.in/blogs/${currentPage}`;

  return (
    <>
      <Helmet>
        <title>
          {currentPage === 1
            ? "Real Estate Blog by Reliant Housing | Property News & Insights"
            : `Real Estate Blog - Page ${currentPage} | Reliant Housing`}
        </title>

        <meta
          name="description"
          content="Read expert insights on 2 BHK, 3 BHK, and 4 BHK flats in Mansarovar, luxury projects, investment tips, and real estate trends."
        />

        <meta
          name="keywords"
          content="Flats in Mansarovar Jaipur, Property Investment in Mansarovar, Real Estate Trends Jaipur, Home Buying Guides, Luxury Projects in Mansarovar"
        />

        <meta name="robots" content="index, follow" />

        <meta
          property="og:title"
          content={
            currentPage === 1
              ? "Real Estate Blog by Reliant Housing | Property News & Insights"
              : `Real Estate Blog - Page ${currentPage} | Reliant Housing`
          }
        />
        <meta
          property="og:description"
          content="Read expert insights on 2 BHK, 3 BHK, and 4 BHK flats in Mansarovar, luxury projects, investment tips, and real estate trends."
        />
        <meta property="og:url" content={canonicalUrl} />
      </Helmet>

      <div className="bg-[#f6f3ef] font-inter text-gray-800 overflow-x-hidden min-h-screen">
        {/* ================= HERO ================= */}
        <section className="relative h-[500px] md:h-[550px] overflow-hidden">
          {/* Background Image */}
          <motion.img
            src="/images/blog.png"
            alt="Blog"
            className="w-full h-full object-cover"
            loading="lazy"
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 2, ease: "easeOut" }}
          />

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent" />

          {/* Content */}
          <div className="flex justify-center items-center flex-col absolute inset-0 px-6 md:px-10 lg:px-20">
            {/* Breadcrumb */}
            <motion.p
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 1 }}
              className="text-white text-sm tracking-[3px] ml-2 uppercase font-medium flex items-center gap-3"
            >
              <span>HOME • BLOG</span>
            </motion.p>

            {/* Heading */}
            <motion.h1
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 1.4, ease: "easeOut" }}
              className="text-white text-5xl lg:text-7xl font-light leading-tight -mt-2"
            >
              Our blog
            </motion.h1>
          </div>
        </section>

        {/* ================= CONTENT ================= */}
        <div
          ref={blogSectionRef}
          className="bg-white rounded-t-[15px] md:rounded-t-[30px] -mt-10 relative z-10 shadow-sm"
        >
          <section className="py-16 md:py-20">
            <div className="max-w-6xl mx-auto px-6">
              {/* FILTERS */}
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
                className="flex flex-wrap items-center justify-between gap-4 mb-12"
              >
                <div className="flex flex-wrap gap-2.5">
                  {["All Post", "Trending", "Real Estate", "Guide"].map(
                    (filter) => (
                      <button
                        key={filter}
                        type="button"
                        onClick={() => handleFilterChange(filter)}
                        className={`px-5 py-2 rounded-full cursor-pointer text-sm font-medium transition-all duration-200 ${
                          activeFilter === filter
                            ? "bg-gray-900 text-white shadow-sm border border-gray-900"
                            : "border border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400"
                        }`}
                      >
                        {filter}
                      </button>
                    )
                  )}
                </div>

                {/* Subtitle / Article Count indicator */}
                {totalBlogs > 0 && !loading && (
                  <span className="text-xs text-gray-500 font-medium tracking-wide uppercase">
                    {totalBlogs} {totalBlogs === 1 ? "Article" : "Articles"} Available
                  </span>
                )}
              </motion.div>

              {!loading && totalPages > 1 && (
                <nav
                  aria-label="Blog pagination"
                  className="flex items-center justify-between gap-4 mb-8 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3"
                >
                  <p className="text-sm text-gray-600">
                    Page <span className="font-semibold text-gray-900">{currentPage}</span> of {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                      className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= totalPages}
                      className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}

              <div className="grid lg:grid-cols-[2fr_1fr] gap-12 lg:gap-14">
                {/* BLOG LIST */}
                <div className="space-y-8">
                  {loading ? (
                    /* SKELETON LOADERS */
                    <div className="space-y-8 animate-pulse">
                      {[1, 2, 3].map((n) => (
                        <div
                          key={n}
                          className="flex flex-col md:flex-row gap-8 pb-8 border-b border-gray-100"
                        >
                          <div className="w-full md:w-[320px] h-[240px] bg-gray-200 rounded-3xl shrink-0" />
                          <div className="flex-1 space-y-4 py-2">
                            <div className="flex justify-between items-center">
                              <div className="h-5 w-20 bg-gray-200 rounded-full" />
                              <div className="h-4 w-24 bg-gray-200 rounded" />
                            </div>
                            <div className="h-7 w-4/5 bg-gray-200 rounded-lg" />
                            <div className="space-y-2">
                              <div className="h-4 w-full bg-gray-200 rounded" />
                              <div className="h-4 w-5/6 bg-gray-200 rounded" />
                              <div className="h-4 w-2/3 bg-gray-200 rounded" />
                            </div>
                            <div className="h-5 w-28 bg-gray-200 rounded mt-4" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : allPosts.length === 0 ? (
                    /* EMPTY STATE */
                    <div className="py-16 text-center bg-gray-50 rounded-3xl border border-gray-200/70 p-8 my-6">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                        <SearchIcon size={24} />
                      </div>
                      <h3 className="font-playfair text-2xl text-gray-800 font-semibold mb-2">
                        No articles found
                      </h3>
                      <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                        We couldn't find any blogs matching your criteria. Try
                        clearing your search or selecting another category.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-gray-900 text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-colors shadow-sm cursor-pointer"
                      >
                        <RotateCcw size={15} />
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    /* BLOG CARDS */
                    allPosts.map((post, index) => (
                      <motion.div
                        key={post._id}
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: 0.5,
                          ease: [0.25, 0.1, 0.25, 1],
                          delay: Math.min(index * 0.04, 0.3),
                        }}
                      >
                        <Link
                          to={`/blogs/${post.slug}`}
                          className="block group"
                        >
                          <div className="flex flex-col md:flex-row gap-8 lg:gap-10 cursor-pointer">
                            {/* Image */}
                            <motion.img
                              whileHover={{ scale: 1.02 }}
                              loading="lazy"
                              transition={{ duration: 0.3 }}
                              src={post.coverImage}
                              alt={post.coverImageAlt || post.title}
                              className="w-full md:w-[320px] lg:w-[340px] h-[250px] md:h-[280px] object-cover rounded-3xl shadow-sm shrink-0"
                            />

                            {/* Content */}
                            <div className="flex-1 flex flex-col justify-between py-1">
                              <div>
                                <div className="flex items-center justify-between mb-3">
                                  <span className="text-xs px-3.5 py-1 bg-gray-100 rounded-full text-gray-600 font-medium capitalize">
                                    {post.category || "General"}
                                  </span>

                                  <span className="text-xs text-gray-400">
                                    {new Date(
                                      post.createdAt
                                    ).toLocaleDateString("en-GB", {
                                      day: "2-digit",
                                      month: "2-digit",
                                      year: "numeric",
                                    })}
                                  </span>
                                </div>

                                <h2 className="font-playfair text-2xl lg:text-[26px] leading-snug mb-3 text-gray-900 group-hover:text-red-700 transition-colors">
                                  {post.title}
                                </h2>

                                <p className="text-gray-500 text-sm md:text-base leading-relaxed mb-4 line-clamp-3">
                                  {post.excerpt}
                                </p>
                              </div>

                              <div>
                                <span className="text-sm font-semibold text-gray-900 group-hover:text-red-700 transition-colors inline-flex items-center gap-1">
                                  Continue Reading
                                  <ChevronRight size={15} />
                                </span>
                              </div>
                            </div>
                          </div>
                        </Link>

                        {index !== allPosts.length - 1 && (
                          <div className="mt-8 border-t border-gray-200/80" />
                        )}
                      </motion.div>
                    ))
                  )}

                  {/* ================= PAGINATION CONTROLS ================= */}
                  {totalPages > 1 && (
                    <div className="mt-12 pt-8 border-t border-gray-200">
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        {/* Summary counter */}
                        <p className="text-xs md:text-sm text-gray-500 order-2 sm:order-1">
                          Showing{" "}
                          <span className="font-semibold text-gray-800">
                            {startRecord}
                          </span>{" "}
                          to{" "}
                          <span className="font-semibold text-gray-800">
                            {endRecord}
                          </span>{" "}
                          of{" "}
                          <span className="font-semibold text-gray-800">
                            {totalBlogs}
                          </span>{" "}
                          blogs
                        </p>

                        {/* Pagination Links */}
                        <nav
                          aria-label="Blog pagination"
                          className="flex items-center gap-1.5 order-1 sm:order-2"
                        >
                          {/* First Page (chevrons left) */}
                          {totalPages > 4 && (
                            <Link
                              to={getPageLink(1)}
                              onClick={(e) => {
                                e.preventDefault();
                                handlePageChange(1);
                              }}
                              aria-disabled={currentPage === 1 || loading}
                              aria-label="First page"
                              className={`hidden md:inline-flex p-2 rounded-full border border-gray-300 text-gray-600 transition-colors ${
                                currentPage === 1 || loading
                                  ? "opacity-30 pointer-events-none"
                                  : "hover:bg-gray-100"
                              }`}
                            >
                              <ChevronsLeft size={16} />
                            </Link>
                          )}

                          {/* Previous Button */}
                          <Link
                            to={getPageLink(Math.max(1, currentPage - 1))}
                            onClick={(e) => {
                              e.preventDefault();
                              handlePageChange(currentPage - 1);
                            }}
                            aria-disabled={currentPage === 1 || loading}
                            aria-label="Previous page"
                            className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-gray-300 text-xs md:text-sm font-medium text-gray-700 transition-colors ${
                              currentPage === 1 || loading
                                ? "opacity-30 pointer-events-none"
                                : "hover:bg-gray-100"
                            }`}
                          >
                            <ChevronLeft size={15} />
                            <span className="hidden xs:inline">Prev</span>
                          </Link>

                          {/* Page Numbers */}
                          <div className="flex items-center gap-1">
                            {getPaginationItems(currentPage, totalPages).map(
                              (item, idx) => {
                                if (typeof item === "string") {
                                  return (
                                    <span
                                      key={`ellipsis-${idx}`}
                                      className="px-2 text-gray-400 select-none text-sm"
                                    >
                                      …
                                    </span>
                                  );
                                }

                                const isCurrent = item === currentPage;
                                return (
                                  <Link
                                    key={`page-${item}`}
                                    to={getPageLink(item)}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handlePageChange(item);
                                    }}
                                    aria-current={isCurrent ? "page" : undefined}
                                    className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-xs md:text-sm font-medium transition-all duration-200 cursor-pointer ${
                                      isCurrent
                                        ? "bg-gray-900 text-white shadow-sm font-semibold pointer-events-none"
                                        : "border border-gray-200 text-gray-700 hover:bg-gray-100 hover:text-black"
                                    }`}
                                  >
                                    {item}
                                  </Link>
                                );
                              }
                            )}
                          </div>

                          {/* Next Button */}
                          <Link
                            to={getPageLink(
                              Math.min(totalPages, currentPage + 1)
                            )}
                            onClick={(e) => {
                              e.preventDefault();
                              handlePageChange(currentPage + 1);
                            }}
                            aria-disabled={currentPage === totalPages || loading}
                            aria-label="Next page"
                            className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-gray-300 text-xs md:text-sm font-medium text-gray-700 transition-colors ${
                              currentPage === totalPages || loading
                                ? "opacity-30 pointer-events-none"
                                : "hover:bg-gray-100"
                            }`}
                          >
                            <span className="hidden xs:inline">Next</span>
                            <ChevronRight size={15} />
                          </Link>

                          {/* Last Page (chevrons right) */}
                          {totalPages > 4 && (
                            <Link
                              to={getPageLink(totalPages)}
                              onClick={(e) => {
                                e.preventDefault();
                                handlePageChange(totalPages);
                              }}
                              aria-disabled={currentPage === totalPages || loading}
                              aria-label="Last page"
                              className={`hidden md:inline-flex p-2 rounded-full border border-gray-300 text-gray-600 transition-colors ${
                                currentPage === totalPages || loading
                                  ? "opacity-30 pointer-events-none"
                                  : "hover:bg-gray-100"
                              }`}
                            >
                              <ChevronsRight size={16} />
                            </Link>
                          )}
                        </nav>
                      </div>
                    </div>
                  )}
                </div>

                {/* SIDEBAR */}
                <aside className="space-y-12">
                  {/* ================= SEARCH ================= */}
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
                  >
                    <h3 className="font-playfair text-lg font-semibold mb-4 text-gray-900">
                      Search
                    </h3>

                    <div className="relative">
                      <input
                        type="text"
                        value={search}
                        onChange={handleSearchChange}
                        placeholder="Search articles..."
                        className="w-full pl-4 pr-10 py-3 rounded-full bg-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 border border-gray-200 transition"
                      />
                      <SearchIcon
                        size={16}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                      />
                    </div>
                  </motion.div>

                  {/* ================= CATEGORIES ================= */}
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                  >
                    <h3 className="font-playfair text-lg font-semibold mb-4 text-gray-900">
                      Categories
                    </h3>

                    <ul className="space-y-3 text-sm text-gray-600">
                      {["All Post", "Trending", "Real Estate", "Guide"].map(
                        (cat, index) => (
                          <motion.li
                            key={cat}
                            initial={{ opacity: 0, x: -10 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            transition={{
                              duration: 0.3,
                              delay: index * 0.05,
                            }}
                            viewport={{ once: true }}
                            onClick={() => handleFilterChange(cat)}
                            whileHover={{ x: 5 }}
                            className={`cursor-pointer transition flex items-center justify-between py-1 border-b border-gray-100 ${
                              activeFilter === cat
                                ? "text-gray-950 font-semibold"
                                : "hover:text-black"
                            }`}
                          >
                            <span>{cat}</span>
                            <ChevronRight
                              size={14}
                              className={`transition-opacity ${
                                activeFilter === cat
                                  ? "opacity-100 text-gray-900"
                                  : "opacity-40"
                              }`}
                            />
                          </motion.li>
                        )
                      )}
                    </ul>
                  </motion.div>

                  {/* ================= RECENT POSTS ================= */}
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                  >
                    <h3 className="font-playfair text-lg font-semibold mb-4 text-gray-900">
                      Recent posts
                    </h3>

                    <div className="space-y-4">
                      {(recentPosts.length > 0
                        ? recentPosts
                        : allPosts.slice(0, 3)
                      ).map((post, index) => (
                        <motion.div
                          key={`recent-${post._id}`}
                          initial={{ opacity: 0, y: 15 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true }}
                          transition={{
                            duration: 0.4,
                            delay: index * 0.08,
                          }}
                          whileHover={{ y: -2 }}
                          className="flex gap-3.5 items-center cursor-pointer group"
                        >
                          <motion.img
                            whileHover={{ scale: 1.05 }}
                            loading="lazy"
                            transition={{ duration: 0.3 }}
                            src={post.coverImage}
                            alt={post.coverImageAlt || post.title}
                            className="w-16 h-16 object-cover rounded-xl shrink-0 shadow-xs"
                          />

                          <Link
                            to={`/blogs/${post.slug}`}
                            className="flex-1 min-w-0"
                          >
                            <p className="text-xs text-gray-400 mb-0.5">
                              {new Date(post.createdAt).toLocaleDateString(
                                "en-GB",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                }
                              )}
                            </p>
                            <p className="text-sm font-medium text-gray-800 group-hover:text-red-700 group-hover:underline line-clamp-2 transition-colors leading-snug">
                              {post.title}
                            </p>
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                </aside>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
};

export default BlogPage;
