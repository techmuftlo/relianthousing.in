import React, { useEffect, useState } from "react";
import { getProjects, deleteProject } from "../../api/api";
import type { Project } from "../../api/api";
import { Link } from "react-router";
import {
  Pencil, Trash2, PenLine, Search, X,
  Loader2, Building2, MapPin, Layers,
} from "lucide-react";

/* ─────────────────────────────────────────
   Status badge config
───────────────────────────────────────── */
const statusStyle = (status: string) => {
  switch (status) {
    case "Ready To Move":              return "bg-emerald-50 text-emerald-600 border border-emerald-100";
    case "Under Construction": return "bg-amber-50  text-amber-600  border border-amber-100";
    case "Sold Out":           return "bg-zinc-100  text-zinc-500   border border-zinc-200";
    default:                   return "bg-zinc-100  text-zinc-500   border border-zinc-200";
  }
};
const statusDot = (status: string) => {
  switch (status) {
    case "Ready To Move":              return "bg-emerald-400";
    case "Under Construction": return "bg-amber-400";
    default:                   return "bg-zinc-400";
  }
};

/* ─────────────────────────────────────────
   Delete Modal
───────────────────────────────────────── */
const DeleteModal: React.FC<{
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
  deleting: boolean;
}> = ({ title, onConfirm, onCancel, deleting }) => (
  <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
    <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-zinc-100">
      <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
        <Trash2 size={20} className="text-[#DD2A1B]" />
      </div>
      <h3 className="text-base font-bold text-[#0f0f0f] mb-1">Delete this project?</h3>
      <p className="text-sm text-zinc-500 mb-1">You're about to permanently delete:</p>
      <p className="text-sm font-semibold text-zinc-800 mb-2 line-clamp-2">"{title}"</p>
      <p className="text-xs text-zinc-400 mb-6">This cannot be undone.</p>
      <div className="flex gap-3">
        <button type="button" onClick={onCancel} disabled={deleting}
          className="flex-1 px-4 py-2.5 text-sm font-medium text-zinc-600 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
          Cancel
        </button>
        <button type="button" onClick={onConfirm} disabled={deleting}
          className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#DD2A1B] hover:bg-[#DD2A1B] rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
          {deleting ? <><Loader2 size={13} className="animate-spin" />Deleting…</> : "Delete"}
        </button>
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Skeleton
───────────────────────────────────────── */
const SkeletonRow = () => (
  <div className="bg-white border border-zinc-100 rounded-2xl p-4 flex items-center gap-4 animate-pulse shadow-sm">
    <div className="w-16 h-16 rounded-xl bg-zinc-100 flex-shrink-0" />
    <div className="flex-1 space-y-2.5">
      <div className="h-4 bg-zinc-100 rounded-full w-2/5" />
      <div className="h-3 bg-zinc-100 rounded-full w-1/3" />
      <div className="h-5 bg-zinc-100 rounded-full w-24" />
    </div>
    <div className="flex gap-2 flex-shrink-0">
      <div className="h-8 w-8 bg-zinc-100 rounded-xl" />
      <div className="h-8 w-8 bg-zinc-100 rounded-xl" />
      <div className="h-8 w-8 bg-zinc-100 rounded-xl" />
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Project Row
───────────────────────────────────────── */
const ProjectRow: React.FC<{
  project: Project;
  onDelete: (p: Project) => void;
}> = ({ project: p, onDelete }) => (
  <div className="bg-white border border-zinc-100 rounded-2xl p-4 flex items-center gap-4 hover:shadow-md hover:border-zinc-200 transition-all duration-200 group shadow-sm">
    {/* Cover image */}
    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-zinc-100 flex-shrink-0 border border-zinc-100">
      {p.image ? (
        <img src={p.image} alt={p.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Building2 size={20} className="text-zinc-300" />
        </div>
      )}
    </div>

    {/* Info */}
    <div className="flex-1 min-w-0">
      <h3 className="text-sm font-bold text-[#0f0f0f] leading-snug truncate">{p.title}</h3>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
        {p.location && (
          <span className="flex items-center gap-1 text-xs text-zinc-400">
            <MapPin size={10} className="flex-shrink-0" />{p.location}
          </span>
        )}
        {p.config && (
          <span className="flex items-center gap-1 text-xs text-zinc-400">
            <Layers size={10} className="flex-shrink-0" />{p.config}
          </span>
        )}
        {p.units && <span className="text-xs text-zinc-400">{p.units}</span>}
      </div>

      <div className="flex items-center gap-2 mt-2 flex-wrap">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusStyle(p.status)}`}>
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDot(p.status)}`} />
          {p.status}
        </span>
        {p.rera && (
          <span className="text-[11px] text-zinc-400 font-medium bg-zinc-50 border border-zinc-200 px-2 py-0.5 rounded-full">
            RERA: {p.rera}
          </span>
        )}
      </div>
    </div>

    {/* Actions */}
    <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
      {/* <Link to={`/projects/${p.slug}`} target="_blank" title="View live"
        className="w-8 h-8 flex items-center justify-center rounded-xl text-zinc-400 hover:text-blue-500 hover:bg-blue-50 border border-zinc-200 hover:border-blue-100 transition-all">
        <Eye size={14} />
      </Link> */}
      <Link to={`/admin/projects/edit/${p._id}`} title="Edit"
        className="w-8 h-8 flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#0f0f0f] hover:bg-zinc-100 border border-zinc-200 hover:border-zinc-300 transition-all">
        <Pencil size={14} />
      </Link>
      <button onClick={() => onDelete(p)} title="Delete"
        className="w-8 h-8 flex items-center justify-center rounded-xl text-zinc-400 hover:text-[#DD2A1B] hover:bg-red-50 border border-zinc-200 hover:border-red-100 transition-all">
        <Trash2 size={14} />
      </button>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Main
───────────────────────────────────────── */
const ProjectList: React.FC = () => {
  const [projects, setProjects]         = useState<Project[]>([]);
  const [filtered, setFiltered]         = useState<Project[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await getProjects();
      setProjects(res.data.data);
      setFiltered(res.data.data);
    } catch (err) {
      console.error("Error fetching projects:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProjects(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      projects.filter((p) => {
        const matchSearch = !q ||
          p.title?.toLowerCase().includes(q) ||
          p.location?.toLowerCase().includes(q) ||
          p.config?.toLowerCase().includes(q) ||
          p.rera?.toLowerCase().includes(q);
        const matchStatus = statusFilter === "All" || p.status === statusFilter;
        return matchSearch && matchStatus;
      })
    );
  }, [search, statusFilter, projects]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget._id);
      await fetchProjects();
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const statusCounts = {
    "Ready To Move":                projects.filter(p => p.status === "Ready To Move").length,
    "Under Construction": projects.filter(p => p.status === "Under Construction").length,
    "Sold Out":           projects.filter(p => p.status === "Sold Out").length,
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f4f4f5] mt-12 lg:mt-0">
      {deleteTarget && (
        <DeleteModal
          title={deleteTarget.title}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
          deleting={deleting}
        />
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
              <p className="text-[#DD2A1B] text-[11px] tracking-[0.2em] uppercase font-bold">Projects</p>
            </div>
            <h1 style={{ fontFamily: "'Playfair Display', serif" }}
              className="text-3xl font-bold text-[#0f0f0f] tracking-tight leading-tight">
              All Projects
            </h1>
            {!loading && (
              <p className="text-zinc-400 text-sm mt-1">
                {projects.length} {projects.length === 1 ? "project" : "projects"} total
              </p>
            )}
          </div>
          <Link to="/admin/projects/create"
            className="flex items-center gap-2 px-4 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.97]">
            <PenLine size={14} />
            <span>New Project</span>
          </Link>
        </div>

        {/* Status filter pills */}
        {!loading && projects.length > 0 && (
          <div className="flex gap-2 mb-5 flex-wrap">
            {(["All", "Under Construction", "Ready To Move", "Sold Out"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  statusFilter === s
                    ? "bg-[#DD2A1B] text-white border-[#DD2A1B] shadow-sm"
                    : "bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300"
                }`}>
                {s === "All" ? `All (${projects.length})` : `${s} (${statusCounts[s] ?? 0})`}
              </button>
            ))}
          </div>
        )}

        {/* Search */}
        {!loading && projects.length > 0 && (
          <div className="relative mb-5">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, location, config or RERA…"
              className="w-full pl-9 pr-9 py-3 bg-white border border-zinc-200 rounded-xl text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#DD2A1B] focus:ring-2 focus:ring-[#e63946]/10 transition-all shadow-sm" />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors">
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-zinc-50 flex items-center justify-center mb-4">
              <Building2 size={26} className="text-zinc-300" />
            </div>
            <p className="text-zinc-800 font-bold text-base">No projects yet</p>
            <p className="text-zinc-400 text-sm mt-1 mb-6">Add your first project listing to get started.</p>
            <Link to="/admin/projects/create"
              className="px-5 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all">
              Create first project
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm flex flex-col items-center justify-center py-14 text-center px-6">
            <Search size={22} className="text-zinc-300 mb-3" />
            <p className="text-zinc-700 font-semibold">No results found</p>
            <p className="text-zinc-400 text-sm mt-1">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => (
              <ProjectRow key={p._id} project={p} onDelete={setDeleteTarget} />
            ))}
        </div>
        )}
      </div>
    </div>
  );
};

export default ProjectList;
