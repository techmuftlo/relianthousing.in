import React, { useEffect, useState } from "react";
import { getEvents, deleteEvent } from "../../api/api";
import { Link } from "react-router";
import {
  Trash2,
  Pencil,
  PenLine,
  CalendarDays,
  ImageOff,
  Search,
  X,
  Loader2,
  BookOpen,
} from "lucide-react";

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
      <h3 className="text-base font-bold text-[#0f0f0f] mb-1">Delete this event?</h3>
      <p className="text-sm text-zinc-500 mb-1">You're about to permanently delete:</p>
      <p className="text-sm font-semibold text-zinc-800 mb-2 line-clamp-2">"{title}"</p>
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
  <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden shadow-sm animate-pulse">
    <div className="h-44 bg-zinc-100" />
    <div className="p-4 space-y-3">
      <div className="h-4 bg-zinc-100 rounded-full w-3/5" />
      <div className="h-3 bg-zinc-100 rounded-full w-4/5" />
      <div className="h-3 bg-zinc-100 rounded-full w-2/5" />
      <div className="flex gap-2 pt-2 border-t border-zinc-100 mt-3">
        <div className="flex-1 h-8 bg-zinc-100 rounded-xl" />
        <div className="w-9 h-8 bg-zinc-100 rounded-xl" />
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Event Card
───────────────────────────────────────── */
const EventCard: React.FC<{
  event: any;
  onDelete: (e: any) => void;
}> = ({ event: e, onDelete }) => (
  <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden shadow-sm hover:shadow-md hover:border-zinc-200 transition-all duration-200 group flex flex-col">
    {/* Image */}
    <div className="relative h-44 overflow-hidden bg-zinc-100 flex-shrink-0">
      {e.images?.[0] ? (
        <>
          <img
            src={e.images[0]}
            alt={e.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-zinc-300">
          <ImageOff size={28} />
          <span className="text-xs font-medium">No image</span>
        </div>
      )}

      {/* Image count badge */}
      {e.images?.length > 1 && (
        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-sm text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
          +{e.images.length - 1} more
        </div>
      )}
    </div>

    {/* Body */}
    <div className="p-4 flex flex-col flex-1">
      {/* Title */}
      <h3 className="text-[15px] font-bold text-[#0f0f0f] leading-snug line-clamp-2 mb-2">
        {e.title}
      </h3>

      {/* Description */}
      {e.description && (
        <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2 mb-3 flex-1">
          {e.description}
        </p>
      )}

      {/* Meta */}
      {e.createdAt && (
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-4">
          <CalendarDays size={11} />
          {new Date(e.createdAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-3 border-t border-zinc-100">
        <Link
          to={`/admin/events/edit/${e._id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 hover:border-zinc-300 transition-all"
        >
          <Pencil size={12} />
          Edit
        </Link>
        <button
          onClick={() => onDelete(e)}
          className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 bg-zinc-50 hover:bg-red-50 hover:text-[#DD2A1B] border border-zinc-200 hover:border-red-100 transition-all"
          title="Delete"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Main
───────────────────────────────────────── */
const EventList: React.FC = () => {
  const [events, setEvents]             = useState<any[]>([]);
  const [filtered, setFiltered]         = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState("");
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting]         = useState(false);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const res = await getEvents();
      setEvents(res.data.data);
      setFiltered(res.data.data);
    } catch (err) {
      console.error("Failed to load events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEvents(); }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      q ? events.filter((e) => e.title?.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q))
        : events
    );
  }, [search, events]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEvent(deleteTarget._id);
      await fetchEvents();
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
              <p className="text-[#DD2A1B] text-[11px] tracking-[0.2em] uppercase font-bold">Events</p>
            </div>
            <h1
              style={{ fontFamily: "'Playfair Display', serif" }}
              className="text-3xl font-bold text-[#0f0f0f] tracking-tight leading-tight"
            >
              All Events
            </h1>
            {!loading && (
              <p className="text-zinc-400 text-sm mt-1">
                {events.length} {events.length === 1 ? "event" : "events"} total
              </p>
            )}
          </div>

          <Link
            to="/admin/events/create"
            className="flex items-center gap-2 px-4 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.97]"
          >
            <PenLine size={14} />
            New Event
          </Link>
        </div>

        {/* ── Search ── */}
        {!loading && events.length > 0 && (
          <div className="relative mb-6">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events…"
              className="w-full pl-9 pr-9 py-3 bg-white border border-zinc-200 rounded-xl text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10 transition-all shadow-sm"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors">
                <X size={14} />
              </button>
            )}
          </div>
        )}

        {/* ── Grid ── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-zinc-50 flex items-center justify-center mb-4">
              <BookOpen size={26} className="text-zinc-300" />
            </div>
            <p className="text-zinc-800 font-bold text-base">No events yet</p>
            <p className="text-zinc-400 text-sm mt-1 mb-6">Create your first event to get started.</p>
            <Link
              to="/admin/events/create"
              className="px-5 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B] text-white text-sm font-semibold rounded-xl transition-all"
            >
              Create first event
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm flex flex-col items-center justify-center py-14 text-center px-6">
            <Search size={22} className="text-zinc-300 mb-3" />
            <p className="text-zinc-700 font-semibold">No results for "{search}"</p>
            <p className="text-zinc-400 text-sm mt-1">Try a different search term.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((e) => (
              <EventCard key={e._id} event={e} onDelete={setDeleteTarget} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EventList;