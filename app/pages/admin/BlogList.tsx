import React, { useEffect, useState } from "react";
import { getBlogs, deleteBlog } from "../../api/api";
import { Link } from "react-router";
import type { Blog } from "../../api/api";
import {
  Pencil,
  Trash2,
  Eye,
  PenLine,
  Search,
  X,
  Loader2,
  BookOpen,
  Clock,
  User,
  FolderOpen,
  Star,
} from "lucide-react";

/* ─────────────────────────────────────────
   Delete Modal
───────────────────────────────────────── */
const DeleteModal: React.FC<{
  blog: Blog;
  onConfirm: () => void;
  onCancel: () => void;
  deleting: boolean;
}> = ({ blog, onConfirm, onCancel, deleting }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 sm:p-6">
    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-zinc-100">
      <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
        <Trash2 size={20} className="text-[#DD2A1B]" />
      </div>
      <h3 className="text-base font-bold text-[#0f0f0f] mb-1">Delete this post?</h3>
      <p className="text-sm text-zinc-500 mb-1">You're about to permanently delete:</p>
      <p className="text-sm font-semibold text-zinc-800 mb-2 line-clamp-2">"{blog.title}"</p>
      <p className="text-xs text-zinc-400 mb-6">This cannot be undone.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="flex-1 px-4 py-2.5 text-sm font-medium text-zinc-600 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#DD2A1B] hover:bg-[#DD2A1B] rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {deleting ? <><Loader2 size={13} className="animate-spin" />Deleting…</> : "Delete"}
        </button>
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Skeleton Card
───────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white rounded-2xl border border-zinc-100 p-5 animate-pulse shadow-sm">
    <div className="flex items-start justify-between mb-3">
      <div className="h-4 bg-zinc-100 rounded-full w-3/5" />
      <div className="h-5 w-14 bg-zinc-100 rounded-full" />
    </div>
    <div className="h-3 bg-zinc-100 rounded-full w-2/5 mb-4" />
    <div className="flex gap-2 pt-3 border-t border-zinc-100">
      <div className="h-7 flex-1 bg-zinc-100 rounded-lg" />
      <div className="h-7 w-9 bg-zinc-100 rounded-lg" />
      <div className="h-7 w-9 bg-zinc-100 rounded-lg" />
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Blog Card
───────────────────────────────────────── */
const BlogCard: React.FC<{
  blog: Blog;
  index: number;
  onDelete: (b: Blog) => void;
}> = ({ blog: b, index, onDelete }) => (
  <div className="relative bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden hover:shadow-md hover:border-zinc-200 transition-all duration-200 group">
    {/* Left accent bar */}
    <div
      className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl ${
        b.status === "published" ? "bg-emerald-400" : "bg-zinc-300"
      }`}
    />

    <div className="pl-5 pr-4 pt-4 pb-0">
      {/* Top row: index + status */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold text-zinc-300 tracking-widest">
          #{String(index + 1).padStart(2, "0")}
        </span>
        <div className="flex items-center gap-1.5">
          {b.featured && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-500 border border-amber-100">
              <Star size={9} fill="currentColor" />
              Featured
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              b.status === "published"
                ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                : "bg-zinc-100 text-zinc-500 border border-zinc-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                b.status === "published" ? "bg-emerald-400" : "bg-zinc-400"
              }`}
            />
            {b.status === "published" ? "Published" : "Draft"}
          </span>
        </div>
      </div>

      {/* Title */}
      <h3 className="text-[15px] font-bold text-[#0f0f0f] leading-snug mb-2.5 line-clamp-2 pr-1">
        {b.title}
      </h3>

      {/* Meta chips */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {b.author && (
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 bg-zinc-50 border border-zinc-100 rounded-lg px-2 py-0.5">
            <User size={10} className="text-zinc-400" />
            {b.author}
          </span>
        )}
        {b.category && (
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 bg-zinc-50 border border-zinc-100 rounded-lg px-2 py-0.5">
            <FolderOpen size={10} className="text-zinc-400" />
            {b.category}
          </span>
        )}
        {b.readingTime ? (
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 bg-zinc-50 border border-zinc-100 rounded-lg px-2 py-0.5">
            <Clock size={10} className="text-zinc-400" />
            {b.readingTime} min read
          </span>
        ) : null}
      </div>
    </div>

    {/* Action bar */}
    <div className="mx-4 mb-4 flex items-center gap-2 pt-3 border-t border-zinc-100">
      <Link
        to={`/admin/edit/${b._id}`}
        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 hover:border-zinc-300 transition-all"
      >
        <Pencil size={12} />
        Edit
      </Link>
      <Link
        to={`/admin/view/${b.slug}`}
        target="_blank"
        className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 bg-zinc-50 hover:bg-blue-50 hover:text-blue-500 border border-zinc-200 hover:border-blue-100 transition-all"
        title="Preview"
      >
        <Eye size={14} />
      </Link>
      <button
        onClick={() => onDelete(b)}
        className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 bg-zinc-50 hover:bg-red-50 hover:text-[#e63946] border border-zinc-200 hover:border-red-100 transition-all"
        title="Delete"
      >
        <Trash2 size={14} />
      </button>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Main
───────────────────────────────────────── */
const BlogList: React.FC = () => {
  const [blogs, setBlogs]               = useState<Blog[]>([]);
  const [filtered, setFiltered]         = useState<Blog[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Blog | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const res = await getBlogs({ limit: 100 });
      setBlogs(res.data.data);
      setFiltered(res.data.data);
    } catch (err) {
      console.error("Error fetching blogs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBlogs(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      q
        ? blogs.filter(
            (b) =>
              b.title.toLowerCase().includes(q) ||
              (b.category || "").toLowerCase().includes(q) ||
              (b.author || "").toLowerCase().includes(q)
          )
        : blogs
    );
  }, [search, blogs]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBlog(deleteTarget._id);
      await fetchBlogs();
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const published = blogs.filter((b) => b.status === "published").length;
  const drafts    = blogs.filter((b) => b.status === "draft").length;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f4f4f5] mt-12 lg:mt-0">
      {deleteTarget && (
        <DeleteModal
          blog={deleteTarget}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
          deleting={deleting}
        />
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
              <p className="text-[#DD2A1B] text-[11px] tracking-[0.2em] uppercase font-bold">Content</p>
            </div>
            <h1
              style={{ fontFamily: "'Playfair Display', serif" }}
              className="text-3xl font-bold text-[#0f0f0f] tracking-tight leading-tight"
            >
              All Blogs
            </h1>
            {!loading && (
              <p className="text-zinc-400 text-sm mt-1">
                {blogs.length} {blogs.length === 1 ? "post" : "posts"} total
              </p>
            )}
          </div>

          <Link
            to="/admin/create"
            className="flex items-center gap-2 px-4 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.97]"
          >
            <PenLine size={14} />
            <span className="hidden xs:inline">New Post</span>
            <span className="xs:hidden">New</span>
          </Link>
        </div>

        {/* ── Stats ── */}
        {!loading && blogs.length > 0 && (
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-white rounded-2xl border border-zinc-100 px-4 py-3 flex items-center gap-3 shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-[#0f0f0f] leading-none">{published}</p>
                <p className="text-xs text-zinc-400 mt-0.5">Published</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-zinc-100 px-4 py-3 flex items-center gap-3 shadow-sm">
              <div className="w-8 h-8 rounded-xl bg-zinc-100 flex items-center justify-center flex-shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-[#0f0f0f] leading-none">{drafts}</p>
                <p className="text-xs text-zinc-400 mt-0.5">Drafts</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Search ── */}
        {!loading && blogs.length > 0 && (
          <div className="relative mb-5">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author or category…"
              className="w-full pl-9 pr-9 py-3 bg-white border border-zinc-200 rounded-xl text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10 transition-all shadow-sm"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* ── Content ── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : blogs.length === 0 ? (
          <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-zinc-50 flex items-center justify-center mb-4">
              <BookOpen size={26} className="text-zinc-300" />
            </div>
            <p className="text-zinc-800 font-bold text-base">No posts yet</p>
            <p className="text-zinc-400 text-sm mt-1 mb-6">Create your first post to get started.</p>
            <Link
              to="/admin/create"
              className="px-5 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all"
            >
              Write your first post
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm flex flex-col items-center justify-center py-14 text-center px-6">
            <Search size={22} className="text-zinc-300 mb-3" />
            <p className="text-zinc-700 font-semibold">No results for "{search}"</p>
            <p className="text-zinc-400 text-sm mt-1">Try a different title, author or category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((b, idx) => (
              <BlogCard key={b._id} blog={b} index={idx} onDelete={setDeleteTarget} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogList;