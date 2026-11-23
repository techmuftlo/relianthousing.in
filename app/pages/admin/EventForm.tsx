import React, { useState, useEffect, useRef } from "react";
import { createEvent, updateEvent, getEventById } from "../../api/api";
import { useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  Save,
  ImagePlus,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  Images,
} from "lucide-react";

/* ─────────────────────────────────────────
   Error parser
───────────────────────────────────────── */
const parseApiError = (err: unknown): string => {
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const response = e.response as Record<string, unknown> | undefined;
    const data = response?.data as Record<string, unknown> | undefined;
    const msg = data?.message as string | undefined;

    if (!response) return "Network error — check your connection and try again.";
    if (msg) {
      if (msg.includes("validation failed")) return "Please fill in all required fields.";
      if (msg.includes("E11000") || msg.toLowerCase().includes("duplicate"))
        return "An event with this title already exists.";
      return msg;
    }
  }
  return "Something went wrong. Please try again.";
};

/* ─────────────────────────────────────────
   Styled primitives
───────────────────────────────────────── */
const inputNormal =
  "w-full px-4 py-3 bg-white border border-zinc-200 rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10 transition-all duration-200";

const inputErr =
  "w-full px-4 py-3 bg-red-50/30 border border-[#DD2A1B] rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-400/10 transition-all duration-200";

const labelClass =
  "block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-2";

/* ─────────────────────────────────────────
   Section card
───────────────────────────────────────── */
const Section: React.FC<{
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}> = ({ icon, title, children }) => (
  <div className="bg-white border border-zinc-100 rounded-2xl p-6 shadow-sm">
    <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-zinc-100">
      <span className="text-[#DD2A1B]">{icon}</span>
      <h2 className="text-sm font-semibold text-zinc-700 tracking-wide">{title}</h2>
    </div>
    <div className="space-y-5">{children}</div>
  </div>
);

/* ─────────────────────────────────────────
   Image Thumbnail
───────────────────────────────────────── */
const ImageThumb: React.FC<{ src: string; onRemove: () => void }> = ({ src, onRemove }) => (
  <div className="relative group aspect-video rounded-xl overflow-hidden border border-zinc-200 shadow-sm">
    <img src={src} alt="" className="w-full h-full object-cover" />
    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
      <button
        type="button"
        onClick={onRemove}
        className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-red-50 hover:text-[#DD2A1B] text-zinc-700 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Component
───────────────────────────────────────── */
const EventForm: React.FC = () => {
  const { id }    = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const isEdit    = Boolean(id);

  const [title, setTitle]                   = useState("");
  const [description, setDescription]       = useState("");
  const [images, setImages]                 = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [preview, setPreview]               = useState<string[]>([]);

  const [loading, setLoading]       = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  /* ── Fetch event ── */
  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setFetchLoading(true);
        const res  = await getEventById(id);
        const data = res.data.data;
        setTitle(data.title);
        setDescription(data.description);
        setExistingImages(data.images || []);
        setPreview(data.images || []);
      } catch (err) {
        setError(parseApiError(err));
      } finally {
        setFetchLoading(false);
      }
    })();
  }, [id]);

  /* ── Cleanup blob URLs ── */
  useEffect(() => {
    return () => {
      preview.forEach((p) => { if (p.startsWith("blob:")) URL.revokeObjectURL(p); });
    };
  }, []);

  /* ── Handle file selection ── */
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    setImages((prev) => [...prev, ...files]);
    setPreview((prev) => [...prev, ...files.map((f) => URL.createObjectURL(f))]);
  };

  /* ── Remove image ── */
  const removeImage = (src: string) => {
    if (src.startsWith("blob:")) {
      // New file — remove from images array by matching blob URL index
      const blobPreviews = preview.filter((p) => p.startsWith("blob:"));
      const blobIdx = blobPreviews.indexOf(src);
      setImages((prev) => prev.filter((_, i) => i !== blobIdx));
      URL.revokeObjectURL(src);
    } else {
      setExistingImages((prev) => prev.filter((i) => i !== src));
    }
    setPreview((prev) => prev.filter((p) => p !== src));
  };

  /* ── Submit ── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setFieldErrors({});
    setSuccessMsg(null);

    // Client validation
    const errs: Record<string, string> = {};
    if (!title.trim())       errs.title       = "Event title is required.";
    if (!description.trim()) errs.description = "Description is required.";
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setError("Please fix the highlighted fields below.");
      return;
    }

    try {
      setLoading(true);
      if (isEdit && id) {
        await updateEvent(id, { title, description, images, existingImages });
        setSuccessMsg("Event updated successfully!");
      } else {
        await createEvent({ title, description, images });
        setSuccessMsg("Event created successfully!");
      }
      setTimeout(() => navigate("/admin/events"), 1200);
    } catch (err) {
      setError(parseApiError(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setLoading(false);
    }
  };

  /* ── Loading skeleton ── */
  if (fetchLoading) {
    return (
      <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f9f9f9] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-zinc-400">
          <Loader2 size={28} className="animate-spin text-[#DD2A1B]" />
          <p className="text-sm">Loading event data…</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f9f9f9] mt-12 lg:mt-0">

      {/* ── Sticky top bar ── */}
      <div className="bg-white border-b border-zinc-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/admin/events")}
            className="flex items-center gap-2 text-zinc-400 hover:text-black text-sm transition-colors font-medium"
          >
            <ArrowLeft size={15} />
            All Events
          </button>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
              {isEdit ? "Editing event" : "New event"}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

        {/* ── Page title ── */}
        <div className="mb-7">
          <h1 style={{ fontFamily: "'Playfair Display', serif" }} className="text-3xl font-bold text-[#0f0f0f] tracking-tight">
            {isEdit ? "Edit Event" : "Create New Event"}
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            {isEdit ? "Update the details below and save your changes." : "Fill in the details below to publish a new event."}
          </p>
        </div>

        {/* ── Global error ── */}
        {error && (
          <div className="mb-6 flex items-start gap-3 px-4 py-3.5 bg-red-50 border border-red-200 rounded-xl text-sm">
            <AlertCircle size={16} className="text-[#DD2A1B] mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-[#DD2A1B]">Submission failed</p>
              <p className="text-[#DD2A1B] mt-0.5">{error}</p>
            </div>
            <button type="button" onClick={() => setError(null)} className="text-[#DD2A1B]/60 hover:text-[#DD2A1B] transition-colors">
              <X size={15} />
            </button>
          </div>
        )}

        {/* ── Success ── */}
        {successMsg && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-600 text-sm font-medium">
            <CheckCircle2 size={16} />
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* ── Details ── */}
          <Section icon={<FileText size={16} />} title="Event Details">
            {/* Title */}
            <div>
              <label className={labelClass}>Event Title *</label>
              <input
                value={title}
                onChange={(e) => { setTitle(e.target.value); setFieldErrors((p) => ({ ...p, title: "" })); }}
                placeholder="Enter a clear event title…"
                className={fieldErrors.title ? inputErr : inputNormal}
              />
              {fieldErrors.title && (
                <p className="flex items-center gap-1.5 text-[#DD2A1B] text-xs mt-1.5 font-medium">
                  <AlertCircle size={11} />{fieldErrors.title}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className={labelClass}>Description *</label>
              <textarea
                value={description}
                onChange={(e) => { setDescription(e.target.value); setFieldErrors((p) => ({ ...p, description: "" })); }}
                rows={6}
                placeholder="Describe the event — what, when, where, and why people should attend…"
                className={`${fieldErrors.description ? inputErr : inputNormal} leading-relaxed`}
              />
              {fieldErrors.description && (
                <p className="flex items-center gap-1.5 text-[#DD2A1B] text-xs mt-1.5 font-medium">
                  <AlertCircle size={11} />{fieldErrors.description}
                </p>
              )}
              <p className="text-zinc-400 text-xs mt-1.5">{description.length} characters</p>
            </div>
          </Section>

          {/* ── Images ── */}
          <Section icon={<Images size={16} />} title={`Images ${preview.length > 0 ? `(${preview.length})` : ""}`}>
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />

            {/* Upload zone */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-zinc-200 rounded-xl py-8 flex flex-col items-center gap-3 hover:border-[#DD2A1B] hover:bg-red-50/30 transition-all group"
            >
              <div className="w-10 h-10 rounded-full bg-zinc-100 group-hover:bg-red-100 flex items-center justify-center transition-colors">
                <ImagePlus size={18} className="text-zinc-400 group-hover:text-[#DD2A1B] transition-colors" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-zinc-600">Click to upload images</p>
                <p className="text-xs text-zinc-400 mt-0.5">PNG, JPG, WebP — multiple allowed</p>
              </div>
            </button>

            {/* Image grid */}
            {preview.length > 0 && (
              <div>
                <p className={`${labelClass} mt-2`}>Uploaded images</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {preview.map((src, i) => (
                    <ImageThumb key={i} src={src} onRemove={() => removeImage(src)} />
                  ))}

                  {/* Add more tile */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-video rounded-xl border-2 border-dashed border-zinc-200 hover:border-[#DD2A1B] hover:bg-red-50/30 flex flex-col items-center justify-center gap-2 text-zinc-400 hover:text-[#DD2A1B] transition-all group"
                  >
                    <ImagePlus size={18} />
                    <span className="text-xs font-medium">Add more</span>
                  </button>
                </div>
              </div>
            )}
          </Section>

          {/* ── Action bar ── */}
          <div className="flex items-center justify-between pt-2 pb-10">
            <button
              type="button"
              onClick={() => navigate("/admin/events")}
              className="px-5 py-2.5 text-sm font-medium text-zinc-500 hover:text-black border border-zinc-200 hover:border-zinc-400 rounded-xl transition-all"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2.5 px-7 py-3 bg-[#DD2A1B] hover:bg-[#DD2A1B] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98]"
            >
              {loading ? (
                <><Loader2 size={15} className="animate-spin" />{isEdit ? "Saving…" : "Creating…"}</>
              ) : (
                <><Save size={15} />{isEdit ? "Save Changes" : "Create Event"}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventForm;