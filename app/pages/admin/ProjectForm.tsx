import React, { useEffect, useRef, useState } from "react";
import { createProject, updateProject, getProjectById } from "../../api/api";
import { useNavigate, useParams } from "react-router";
import {
  ArrowLeft, Save, Loader2, AlertCircle, CheckCircle2, X,
  FileText, ImagePlus, MapPin, LayoutGrid, Star, Images,
  Map, Layers, ChevronDown, ChevronUp, Plus, Trash2,
  FileDown, Video,
} from "lucide-react";

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
interface Amenity { title: string; description: string; image: string; newFile?: File; }
interface LocationHighlight { title: string; items: string[]; }
interface FloorPlan { type: string; images: string[]; newFiles?: File[]; }
interface GalleryCategory { category: string; images: string[]; newFiles?: File[]; newPreviews?: string[]; }

interface ProjectFormState {
  title: string; slug: string; description: string;
  location: string; locationURL: string;
  config: string; features: string;
  units: string; towers: string; floors: string;
  status: "Under Construction" | "Ready To Move" | "Sold Out";
  coverImage: string;
  rera: string; walkthroughVideo: string;
  image: string; brochure: string;
  overviewHeadingLine1: string; overviewHeadingHighlight: string; overviewHeadingLine2: string;
  overviewParagraph1: string; overviewParagraph2: string;
  amenities: Amenity[];
  buildingAmenities: string[];
  otherAmenities: { left: string[]; right: string[] };
  locationHighlights: LocationHighlight[];
  gallery: GalleryCategory[];
  floorPlans: FloorPlan[];
}

const EMPTY: ProjectFormState = {
  title: "", slug: "", description: "", location: "", locationURL: "",
  config: "", features: "", units: "", towers: "", floors: "",
  status: "Under Construction", rera: "", walkthroughVideo: "", coverImage: "",
  image: "", brochure: "",
  overviewHeadingLine1: "", overviewHeadingHighlight: "", overviewHeadingLine2: "",
  overviewParagraph1: "", overviewParagraph2: "",
  amenities: [], buildingAmenities: [],
  otherAmenities: { left: [], right: [] },
  locationHighlights: [], gallery: [], floorPlans: [],
};

/* ─────────────────────────────────────────
   API error parser
───────────────────────────────────────── */
const parseApiError = (err: unknown): string => {
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const res = e.response as Record<string, unknown> | undefined;
    const data = res?.data as Record<string, unknown> | undefined;
    const msg = data?.message as string | undefined;
    if (!res) return "Network error — check your connection and try again.";
    if (msg) {
      if (msg.includes("validation failed")) return "Please fill in all required fields.";
      if (msg.includes("E11000") || msg.toLowerCase().includes("duplicate")) return "A project with this title already exists.";
      return msg;
    }
  }
  return "Something went wrong. Please try again.";
};

/* ─────────────────────────────────────────
   Design tokens
───────────────────────────────────────── */
const inp = "w-full px-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10 transition-all";
const inpE = "w-full px-4 py-2.5 bg-red-50/30 border border-red-400 rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-400/10 transition-all";
const lbl = "block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-1.5";
const addBtn = "flex items-center gap-1.5 text-xs font-semibold text-[#e63946] hover:text-[#c1121f] border border-dashed border-[#e63946]/40 hover:border-[#e63946] rounded-xl px-3 py-2 transition-all bg-red-50/30 hover:bg-red-50";
const rmBtn = "w-7 h-7 flex items-center justify-center rounded-lg text-zinc-400 hover:text-[#e63946] hover:bg-red-50 border border-zinc-200 hover:border-red-100 transition-all flex-shrink-0";

/* ─────────────────────────────────────────
   Collapsible Section card
───────────────────────────────────────── */
const Section: React.FC<{
  icon: React.ReactNode; title: string; subtitle?: string;
  children: React.ReactNode; defaultOpen?: boolean;
}> = ({ icon, title, subtitle, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm overflow-hidden">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-6 py-4 border-b border-zinc-100 hover:bg-zinc-50/50 transition-colors text-left">
        <span className="text-[#DD2A1B]">{icon}</span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-zinc-700">{title}</p>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
        {open ? <ChevronUp size={15} className="text-zinc-400" /> : <ChevronDown size={15} className="text-zinc-400" />}
      </button>
      {open && <div className="px-6 py-5 space-y-4">{children}</div>}
    </div>
  );
};

/* ─────────────────────────────────────────
   Field error hint
───────────────────────────────────────── */
const Hint: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? <p className="flex items-center gap-1.5 text-[#DD2A1B] text-xs mt-1.5 font-medium"><AlertCircle size={11} />{msg}</p> : null;

/* ─────────────────────────────────────────
   Image thumbnail with remove overlay
───────────────────────────────────────── */
const ImgThumb: React.FC<{ src: string; onRemove: () => void }> = ({ src, onRemove }) => (
  <div className="relative group aspect-video rounded-xl overflow-hidden border border-zinc-200">
    <img src={src} alt="" className="w-full h-full object-cover" />
    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
      <button type="button" onClick={onRemove}
        className="w-7 h-7 bg-white rounded-full flex items-center justify-center shadow hover:bg-red-50 hover:text-[#DD2A1B] text-zinc-700 transition-colors">
        <X size={13} />
      </button>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════
   MAIN
═══════════════════════════════════════════════════════ */
const ProjectForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<ProjectFormState>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const imageRef = useRef<HTMLInputElement>(null);
  const brochureRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const [newCoverImage, setNewCoverImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");

  // cover image — local preview + file
  const [newImage, setNewImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [newBrochure, setNewBrochure] = useState<File | null>(null);

  /* ── Fetch on edit ── */
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getProjectById(id)
      .then((res) => {
        const d = res.data.data;
        setForm({
          title: d.title || "", slug: d.slug || "", description: d.description || "",
          location: d.location || "", locationURL: d.locationURL || "",
          config: d.config || "", features: d.features || "",
          units: d.units || "", towers: d.towers || "", floors: d.floors || "",
          status: d.status || "Under Construction",
          rera: d.rera || "", walkthroughVideo: d.walkthroughVideo || "",
          image: d.image || "", coverImage: d.coverImage || "", brochure: d.brochure || "",
          overviewHeadingLine1: d.overviewHeadingLine1 || "",
          overviewHeadingHighlight: d.overviewHeadingHighlight || "",
          overviewHeadingLine2: d.overviewHeadingLine2 || "",
          overviewParagraph1: d.overviewParagraph1 || "",
          overviewParagraph2: d.overviewParagraph2 || "",
          amenities: (d.amenities || []).map((a: any) => ({
            title: a.title || "", description: a.description || "", image: a.image || "",
          })),
          buildingAmenities: Array.isArray(d.buildingAmenities)
            ? d.buildingAmenities.map((b: unknown) => typeof b === "string" ? b : (b as any).title || "")
            : [],
          otherAmenities: d.otherAmenities || { left: [], right: [] },
          locationHighlights: (d.locationHighlights || []).map((h: any) => ({
            title: h.title || "", items: h.items || [],
          })),
          gallery: (d.gallery || []).map((g: any) => ({
            category: g.category || "", images: g.images || [],
          })),
          floorPlans: (d.floorPlans || []).map((fp: any) => ({
            type: fp.type || "", images: fp.images || [],
          })),
        });
        setCoverPreview(d.coverImage || "");
        setImagePreview(d.image || "");
      })
      .catch((err) => setGlobalError(parseApiError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  /* ── Generic field setter ── */
  const set = (name: string, value: unknown) => {
    setForm(p => ({ ...p, [name]: value }));
    setFieldErrors(p => { const n = { ...p }; delete n[name]; return n; });
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    set(e.target.name, e.target.value);

  /* ── Amenities ── */
  const addAmenity = () => set("amenities", [...form.amenities, { title: "", description: "", image: "" }]);
  const removeAmenity = (i: number) => set("amenities", form.amenities.filter((_, idx) => idx !== i));
  const updateAmenity = (i: number, k: keyof Amenity, v: string) => {
    const u = [...form.amenities]; u[i] = { ...u[i], [k]: v }; set("amenities", u);
  };
  // Pick a new file for a specific amenity
  const pickAmenityFile = (i: number, file: File) => {
    const u = [...form.amenities];
    u[i] = { ...u[i], newFile: file, image: URL.createObjectURL(file) };
    set("amenities", u);
  };

  /* ── Building amenities ── */
  const addBA = () => set("buildingAmenities", [...form.buildingAmenities, ""]);
  const updateBA = (i: number, v: string) => { const u = [...form.buildingAmenities]; u[i] = v; set("buildingAmenities", u); };
  const removeBA = (i: number) => set("buildingAmenities", form.buildingAmenities.filter((_, idx) => idx !== i));

  /* ── Other amenities ── */
  const addOA = (s: "left" | "right") => set("otherAmenities", { ...form.otherAmenities, [s]: [...form.otherAmenities[s], ""] });
  const updateOA = (s: "left" | "right", i: number, v: string) => { const u = [...form.otherAmenities[s]]; u[i] = v; set("otherAmenities", { ...form.otherAmenities, [s]: u }); };
  const removeOA = (s: "left" | "right", i: number) => set("otherAmenities", { ...form.otherAmenities, [s]: form.otherAmenities[s].filter((_, idx) => idx !== i) });

  /* ── Location highlights ── */
  const addHL = () => set("locationHighlights", [...form.locationHighlights, { title: "", items: [] }]);
  const updateHLKey = (i: number, k: keyof LocationHighlight, v: unknown) => { const u = [...form.locationHighlights]; u[i] = { ...u[i], [k]: v }; set("locationHighlights", u); };
  const removeHL = (i: number) => set("locationHighlights", form.locationHighlights.filter((_, idx) => idx !== i));
  const addHLItem = (i: number) => { const u = [...form.locationHighlights]; u[i] = { ...u[i], items: [...u[i].items, ""] }; set("locationHighlights", u); };
  const updateHLItem = (hi: number, ii: number, v: string) => { const u = [...form.locationHighlights]; const items = [...u[hi].items]; items[ii] = v; u[hi] = { ...u[hi], items }; set("locationHighlights", u); };
  const removeHLItem = (hi: number, ii: number) => { const u = [...form.locationHighlights]; u[hi] = { ...u[hi], items: u[hi].items.filter((_, idx) => idx !== ii) }; set("locationHighlights", u); };

  /* ── Gallery ── */
  const addGalCat = () => set("gallery", [...form.gallery, { category: "", images: [], newFiles: [], newPreviews: [] }]);
  const updateGalCat = (i: number, v: string) => { const u = [...form.gallery]; u[i] = { ...u[i], category: v }; set("gallery", u); };
  const removeGalCat = (i: number) => set("gallery", form.gallery.filter((_, idx) => idx !== i));
  const removeGalImg = (ci: number, ii: number) => {
    const u = [...form.gallery];
    u[ci] = { ...u[ci], images: u[ci].images.filter((_, idx) => idx !== ii) };
    set("gallery", u);
  };
  const removeGalNewImg = (ci: number, ii: number) => {
    const u = [...form.gallery];
    u[ci] = {
      ...u[ci],
      newFiles: (u[ci].newFiles || []).filter((_, idx) => idx !== ii),
      newPreviews: (u[ci].newPreviews || []).filter((_, idx) => idx !== ii),
    };
    set("gallery", u);
  };
  const addGalFiles = (ci: number, files: File[]) => {
    const u = [...form.gallery];
    u[ci] = {
      ...u[ci],
      newFiles: [...(u[ci].newFiles || []), ...files],
      newPreviews: [...(u[ci].newPreviews || []), ...files.map(f => URL.createObjectURL(f))],
    };
    set("gallery", u);
  };

  /* ── Floor plans ── */
  const addFP = () => set("floorPlans", [...form.floorPlans, { type: "", images: [], newFiles: [] }]);
  const updateFPType = (i: number, v: string) => { const u = [...form.floorPlans]; u[i] = { ...u[i], type: v }; set("floorPlans", u); };
  const removeFP = (i: number) => set("floorPlans", form.floorPlans.filter((_, idx) => idx !== i));
  const removeFPImg = (pi: number, ii: number) => {
    const u = [...form.floorPlans];
    u[pi] = { ...u[pi], images: u[pi].images.filter((_, idx) => idx !== ii) };
    set("floorPlans", u);
  };
  const removeFPNewImg = (pi: number, ii: number) => {
    const u = [...form.floorPlans];
    u[pi] = { ...u[pi], newFiles: (u[pi].newFiles || []).filter((_, idx) => idx !== ii) };
    set("floorPlans", u);
  };
  const addFPFiles = (pi: number, files: File[]) => {
    const u = [...form.floorPlans];
    u[pi] = { ...u[pi], newFiles: [...(u[pi].newFiles || []), ...files] };
    set("floorPlans", u);
  };

  /* ══════════════════════════════════════
     SUBMIT — builds FormData that matches
     exactly what the controller expects
  ══════════════════════════════════════ */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setGlobalError(null); setFieldErrors({}); setSuccessMsg(null);

    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = "Project title is required.";
    if (!form.location.trim()) errs.location = "Location is required.";
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      setGlobalError("Please fix the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();

      /* ── Scalar / simple fields ── */
      const SKIP = new Set(["image", "brochure", "coverImage", "amenities", "gallery", "floorPlans",
        "buildingAmenities", "otherAmenities", "locationHighlights"]);
      Object.entries(form).forEach(([key, value]) => {
        if (SKIP.has(key)) return;
        fd.append(key, value as string);
      });

      if (newCoverImage) {
        fd.append("coverImage", newCoverImage);
      } else if (form.coverImage) {
        fd.append("coverImage", form.coverImage);
      }

      /* ── Cover image ── */
      if (newImage) {
        fd.append("image", newImage);
      } else if (form.image) {
        fd.append("image", form.image);   // existing URL — controller skips if no file uploaded
      }

      /* ── Brochure ── */
      if (newBrochure) {
        fd.append("brochure", newBrochure);
      } else if (form.brochure) {
        fd.append("brochure", form.brochure);
      }

      /* ── Amenities — JSON for text fields, file per index ──
         Strip the transient `newFile` / blob preview before sending JSON  */
      const amenitiesPayload = form.amenities.map(a => ({
        title: a.title,
        description: a.description,
        image: a.newFile ? "" : a.image,   // controller will overwrite with S3 URL if file present
      }));
      fd.append("amenities", JSON.stringify(amenitiesPayload));
      form.amenities.forEach((a, i) => {
        if (a.newFile) fd.append(`amenityImages_${i}`, a.newFile);
      });

      /* ── buildingAmenities, otherAmenities, locationHighlights ── */
      fd.append("buildingAmenities", JSON.stringify(form.buildingAmenities));
      fd.append("otherAmenities", JSON.stringify(form.otherAmenities));
      fd.append("locationHighlights", JSON.stringify(form.locationHighlights));

      /* ── Gallery — JSON for structure, files per category per index ──
         Strip transient newFiles / newPreviews before sending JSON       */
      const galleryPayload = form.gallery.map(g => ({
        category: g.category,
        images: g.images,   // existing S3 URLs; controller appends new ones
      }));
      fd.append("gallery", JSON.stringify(galleryPayload));
      form.gallery.forEach((g, ci) => {
        (g.newFiles || []).forEach((file, ji) => {
          fd.append(`galleryImages_${ci}_${ji}`, file);
        });
      });

      /* ── Floor plans — JSON for structure, files per plan per index ── */
      const floorPlansPayload = form.floorPlans.map(fp => ({
        type: fp.type,
        images: fp.images,
      }));
      fd.append("floorPlans", JSON.stringify(floorPlansPayload));
      form.floorPlans.forEach((fp, pi) => {
        (fp.newFiles || []).forEach((file, ji) => {
          fd.append(`floorPlanImages_${pi}_${ji}`, file);
        });
      });

      if (isEdit && id) {
        await updateProject(id, fd);
        setSuccessMsg("Project updated successfully!");
      } else {
        await createProject(fd);
        setSuccessMsg("Project created successfully!");
      }

      setTimeout(() => navigate("/admin/projects"), 1200);
    } catch (err) {
      setGlobalError(parseApiError(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f9f9f9] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-zinc-400">
        <Loader2 size={28} className="animate-spin text-[#DD2A1B]" />
        <p className="text-sm">Loading project…</p>
      </div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f9f9f9] mt-12 lg:mt-0">

      {/* Sticky bar */}
      <div className="bg-white border-b border-zinc-100 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <button type="button" onClick={() => navigate("/admin/projects")}
            className="flex items-center gap-2 text-zinc-400 hover:text-black text-sm transition-colors font-medium">
            <ArrowLeft size={15} />All Projects
          </button>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
              {isEdit ? "Editing project" : "New project"}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">

        <div className="mb-7">
          <h1 style={{ fontFamily: "'Playfair Display', serif" }} className="text-3xl font-bold text-[#0f0f0f] tracking-tight">
            {isEdit ? "Edit Project" : "Create New Project"}
          </h1>
          <p className="text-zinc-400 text-sm mt-1">Sections are collapsible — click any header to expand or collapse.</p>
        </div>

        {globalError && (
          <div className="mb-6 flex items-start gap-3 px-4 py-3.5 bg-red-50 border border-red-200 rounded-xl text-sm">
            <AlertCircle size={16} className="text-[#DD2A1B] mt-0.5 flex-shrink-0" />
            <div className="flex-1"><p className="font-semibold text-[#DD2A1B">Submission failed</p><p className="text-[#DD2A1B] mt-0.5">{globalError}</p></div>
            <button type="button" onClick={() => setGlobalError(null)} className="text-[#DD2A1B] hover:text-[#DD2A1B]"><X size={15} /></button>
          </div>
        )}
        {successMsg && (
          <div className="mb-6 flex items-center gap-3 px-4 py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-600 text-sm font-medium">
            <CheckCircle2 size={16} />{successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* ══ 1 BASIC INFO ══ */}
          <Section icon={<FileText size={16} />} title="Basic Info" subtitle="Title, location, status and project specs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={lbl}>Title *</label>
                <input name="title" value={form.title} onChange={handleChange} placeholder="e.g. Reliant Heights" className={fieldErrors.title ? inpE : inp} />
                <Hint msg={fieldErrors.title} />
              </div>
              <div>
                <label className={lbl}>Slug</label>
                <input name="slug" value={form.slug} onChange={handleChange} placeholder="auto-generated from title" className={inp} />
              </div>
              <div>
                <label className={lbl}>Location *</label>
                <input name="location" value={form.location} onChange={handleChange} placeholder="e.g. Sector 45, Gurugram" className={fieldErrors.location ? inpE : inp} />
                <Hint msg={fieldErrors.location} />
              </div>
              <div>
                <label className={lbl}>Location URL</label>
                <input name="locationURL" value={form.locationURL} onChange={handleChange} placeholder="Google Maps embed URL" className={inp} />
              </div>
              <div>
                <label className={lbl}>Status</label>
                <select name="status" value={form.status} onChange={handleChange} className={`${inp} cursor-pointer`}>
                  <option value="Under Construction">Under Construction</option>
                  <option value="Ready To Move">Ready to Move</option>
                  <option value="Sold Out">Sold Out</option>
                </select>
              </div>
              <div>
                <label className={lbl}>RERA</label>
                <input name="rera" value={form.rera} onChange={handleChange} placeholder="RERA registration number" className={inp} />
              </div>
              <div>
                <label className={lbl}>Config</label>
                <input name="config" value={form.config} onChange={handleChange} placeholder="e.g. 2 BHK, 3 BHK" className={inp} />
              </div>
              <div>
                <label className={lbl}>Features</label>
                <input name="features" value={form.features} onChange={handleChange} placeholder="e.g. Club House, Pool" className={inp} />
              </div>
              <div>
                <label className={lbl}>Units</label>
                <input name="units" value={form.units} onChange={handleChange} placeholder="e.g. 240 Units" className={inp} />
              </div>
              <div>
                <label className={lbl}>Towers</label>
                <input name="towers" value={form.towers} onChange={handleChange} placeholder="e.g. 4 Towers" className={inp} />
              </div>
              <div>
                <label className={lbl}>Floors</label>
                <input name="floors" value={form.floors} onChange={handleChange} placeholder="e.g. G+24 Floors" className={inp} />
              </div>
            </div>
            <div>
              <label className={lbl}>Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows={4}
                placeholder="Full project description…" className={`${inp} leading-relaxed`} />
            </div>
          </Section>

          {/* ══ 2 MEDIA ══ */}
          <Section
            icon={<ImagePlus size={16} />}
            title="Media"
            subtitle="Cover image (hero), thumbnail image, brochure PDF and walkthrough video URL"
          >
            {/* hidden inputs */}
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setNewCoverImage(f);
                setCoverPreview(URL.createObjectURL(f));
              }}
            />

            <input
              ref={imageRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setNewImage(f);
                setImagePreview(URL.createObjectURL(f));
              }}
            />

            <input
              ref={brochureRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => setNewBrochure(e.target.files?.[0] ?? null)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* ───── COVER IMAGE (HERO) ───── */}
              <div>
                <label className={lbl}>Cover Image (Hero)</label>

                {coverPreview ? (
                  <div className="relative group rounded-xl overflow-hidden border border-zinc-200 mb-2">
                    <img
                      src={coverPreview}
                      alt="cover"
                      className="w-full h-36 object-cover"
                    />

                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => coverRef.current?.click()}
                        className="px-3 py-1.5 bg-white text-xs font-semibold rounded-lg hover:bg-zinc-100 transition"
                      >
                        Replace
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCoverPreview("");
                          setNewCoverImage(null);
                          set("coverImage", "");
                        }}
                        className="px-3 py-1.5 bg-[#DD2A1B] text-white text-xs font-semibold rounded-lg hover:bg-[#c1121f] transition"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => coverRef.current?.click()}
                    className="w-full border-2 border-dashed border-zinc-200 rounded-xl h-28 flex flex-col items-center justify-center gap-2 hover:border-[#DD2A1B] hover:bg-red-50/30 transition-all group"
                  >
                    <ImagePlus size={18} className="text-zinc-400 group-hover:text-[#DD2A1B]" />
                    <span className="text-xs text-zinc-400 font-medium">
                      Upload cover image
                    </span>
                  </button>
                )}
              </div>

              {/* ───── THUMBNAIL IMAGE ───── */}
              <div>
                <label className={lbl}>Card Image (Thumbnail)</label>

                {imagePreview ? (
                  <div className="relative group rounded-xl overflow-hidden border border-zinc-200 mb-2">
                    <img
                      src={imagePreview}
                      alt="thumbnail"
                      className="w-full h-36 object-cover"
                    />

                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => imageRef.current?.click()}
                        className="px-3 py-1.5 bg-white text-xs font-semibold rounded-lg hover:bg-zinc-100 transition"
                      >
                        Replace
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview("");
                          setNewImage(null);
                          set("image", "");
                        }}
                        className="px-3 py-1.5 bg-[#DD2A1B] text-white text-xs font-semibold rounded-lg hover:bg-[#c1121f] transition"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => imageRef.current?.click()}
                    className="w-full border-2 border-dashed border-zinc-200 rounded-xl h-28 flex flex-col items-center justify-center gap-2 hover:border-[#DD2A1B] hover:bg-red-50/30 transition-all group"
                  >
                    <ImagePlus size={18} className="text-zinc-400 group-hover:text-[#DD2A1B]" />
                    <span className="text-xs text-zinc-400 font-medium">
                      Upload thumbnail image
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* ───── RIGHT SIDE (PDF + VIDEO) ───── */}
            <div className="mt-4 space-y-4">
              <div>
                <label className={lbl}>Brochure (PDF)</label>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => brochureRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm text-zinc-600 hover:bg-zinc-100 transition-all font-medium"
                  >
                    <FileDown size={14} className="text-zinc-400" />
                    {newBrochure
                      ? newBrochure.name
                      : form.brochure
                        ? "Replace PDF"
                        : "Upload PDF"}
                  </button>

                  {form.brochure && !newBrochure && (
                    <a
                      href={form.brochure}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#DD2A1B] underline font-medium"
                    >
                      View current
                    </a>
                  )}
                </div>

                {newBrochure && (
                  <p className="text-xs text-emerald-600 mt-1.5 font-medium">
                    ✓ {newBrochure.name}
                  </p>
                )}
              </div>

              <div>
                <label className={lbl}>
                  <span className="flex items-center gap-1.5">
                    <Video size={11} />
                    Walkthrough Video URL
                  </span>
                </label>

                <input
                  name="walkthroughVideo"
                  value={form.walkthroughVideo}
                  onChange={handleChange}
                  placeholder="YouTube or Vimeo embed URL"
                  className={inp}
                />
              </div>
            </div>
          </Section>

          {/* ══ 3 OVERVIEW ══ */}
          <Section icon={<LayoutGrid size={16} />} title="Overview Section" subtitle="Heading copy and body paragraphs" defaultOpen={false}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div><label className={lbl}>Heading Line 1</label><input name="overviewHeadingLine1" value={form.overviewHeadingLine1} onChange={handleChange} placeholder="e.g. Experience" className={inp} /></div>
              <div><label className={lbl}>Heading Highlight</label><input name="overviewHeadingHighlight" value={form.overviewHeadingHighlight} onChange={handleChange} placeholder="e.g. Luxury Living" className={inp} /></div>
              <div><label className={lbl}>Heading Line 2</label><input name="overviewHeadingLine2" value={form.overviewHeadingLine2} onChange={handleChange} placeholder="e.g. Redefined" className={inp} /></div>
            </div>
            <div><label className={lbl}>Paragraph 1</label><textarea name="overviewParagraph1" value={form.overviewParagraph1} onChange={handleChange} rows={3} placeholder="First overview paragraph…" className={`${inp} leading-relaxed`} /></div>
            <div><label className={lbl}>Paragraph 2</label><textarea name="overviewParagraph2" value={form.overviewParagraph2} onChange={handleChange} rows={3} placeholder="Second overview paragraph…" className={`${inp} leading-relaxed`} /></div>
          </Section>

          {/* ══ 4 AMENITIES ══ */}
          <Section icon={<Star size={16} />} title="Amenities" subtitle="Feature amenities with title, description and image" defaultOpen={false}>
            <div className="space-y-3">
              {form.amenities.map((a, i) => {
                const fileRef = React.createRef<HTMLInputElement>();
                return (
                  <div key={i} className="bg-zinc-50 border border-zinc-100 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">#{String(i + 1).padStart(2, "0")}</span>
                      <button type="button" onClick={() => removeAmenity(i)} className={rmBtn}><Trash2 size={12} /></button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div><label className={lbl}>Title</label><input value={a.title} onChange={(e) => updateAmenity(i, "title", e.target.value)} placeholder="e.g. Swimming Pool" className={inp} /></div>
                      <div><label className={lbl}>Description</label><input value={a.description} onChange={(e) => updateAmenity(i, "description", e.target.value)} placeholder="Short description" className={inp} /></div>
                      <div>
                        <label className={lbl}>Image</label>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden"
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) pickAmenityFile(i, f); }} />
                        {a.image ? (
                          <div className="relative group rounded-lg overflow-hidden border border-zinc-200 h-16">
                            <img src={a.image} alt="" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <button type="button" onClick={() => fileRef.current?.click()} className="px-2 py-1 bg-white text-[10px] font-semibold rounded hover:bg-zinc-100">Replace</button>
                            </div>
                          </div>
                        ) : (
                          <button type="button" onClick={() => fileRef.current?.click()}
                            className="w-full border-2 border-dashed border-zinc-200 rounded-lg h-16 flex items-center justify-center gap-1.5 hover:border-[#DD2A1B] hover:bg-red-50/30 transition-all group">
                            <ImagePlus size={13} className="text-zinc-400 group-hover:text-[#DD2A1B]" />
                            <span className="text-[11px] text-zinc-400">Upload image</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={addAmenity} className={addBtn}><Plus size={13} />Add Amenity</button>
          </Section>

          {/* ══ 5 BUILDING AMENITIES ══ */}
          <Section icon={<Layers size={16} />} title="Building Amenities" subtitle="Simple string list of building-level amenities" defaultOpen={false}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {form.buildingAmenities.map((a, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input value={a} onChange={(e) => updateBA(i, e.target.value)} placeholder="e.g. 24/7 Security" className={inp} />
                  <button type="button" onClick={() => removeBA(i)} className={rmBtn}><X size={12} /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addBA} className={addBtn}><Plus size={13} />Add Amenity</button>
          </Section>

          {/* ══ 6 OTHER AMENITIES ══ */}
          <Section icon={<LayoutGrid size={16} />} title="Other Amenities" subtitle="Two-column left / right list" defaultOpen={false}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {(["left", "right"] as const).map((side) => (
                <div key={side}>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.15em] mb-3 capitalize">{side} Column</p>
                  <div className="space-y-2 mb-3">
                    {form.otherAmenities[side].map((item, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input value={item} onChange={(e) => updateOA(side, i, e.target.value)} placeholder="Amenity name" className={inp} />
                        <button type="button" onClick={() => removeOA(side, i)} className={rmBtn}><X size={12} /></button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => addOA(side)} className={addBtn}><Plus size={13} />Add</button>
                </div>
              ))}
            </div>
          </Section>

          {/* ══ 7 LOCATION HIGHLIGHTS ══ */}
          <Section icon={<MapPin size={16} />} title="Location Highlights" subtitle="Nearby places grouped by category" defaultOpen={false}>
            <div className="space-y-4">
              {form.locationHighlights.map((hl, hi) => (
                <div key={hi} className="bg-zinc-50 border border-zinc-100 rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <input value={hl.title} onChange={(e) => updateHLKey(hi, "title", e.target.value)} placeholder="Category (e.g. Schools)" className={inp} />
                    <button type="button" onClick={() => removeHL(hi)} className={rmBtn}><Trash2 size={12} /></button>
                  </div>
                  <div className="pl-3 border-l-2 border-zinc-200 space-y-2">
                    {hl.items.map((item, ii) => (
                      <div key={ii} className="flex items-center gap-2">
                        <input value={item} onChange={(e) => updateHLItem(hi, ii, e.target.value)} placeholder="e.g. DPS School — 1.2 km" className={inp} />
                        <button type="button" onClick={() => removeHLItem(hi, ii)} className={rmBtn}><X size={12} /></button>
                      </div>
                    ))}
                    <button type="button" onClick={() => addHLItem(hi)} className={addBtn}><Plus size={13} />Add Item</button>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={addHL} className={addBtn}><Plus size={13} />Add Category</button>
          </Section>

          {/* ══ 8 GALLERY ══ */}
          <Section icon={<Images size={16} />} title={`Gallery${form.gallery.length ? ` (${form.gallery.length} categories)` : ""}`} subtitle="Categorised image collections — upload images per category" defaultOpen={false}>
            <div className="space-y-4">
              {form.gallery.map((cat, ci) => {
                const galRef = React.createRef<HTMLInputElement>();
                return (
                  <div key={ci} className="bg-zinc-50 border border-zinc-100 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <input value={cat.category} onChange={(e) => updateGalCat(ci, e.target.value)} placeholder="Category (e.g. Exterior)" className={inp} />
                      <button type="button" onClick={() => removeGalCat(ci)} className={rmBtn}><Trash2 size={12} /></button>
                    </div>

                    {/* Existing images */}
                    {cat.images.length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-1.5">Existing</p>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                          {cat.images.map((img, ii) => <ImgThumb key={ii} src={img} onRemove={() => removeGalImg(ci, ii)} />)}
                        </div>
                      </div>
                    )}

                    {/* New image previews */}
                    {(cat.newPreviews || []).length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] font-semibold text-emerald-500 uppercase tracking-widest mb-1.5">New ({cat.newPreviews!.length})</p>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                          {cat.newPreviews!.map((src, ii) => <ImgThumb key={ii} src={src} onRemove={() => removeGalNewImg(ci, ii)} />)}
                        </div>
                      </div>
                    )}

                    <input ref={galRef} type="file" accept="image/*" multiple className="hidden"
                      onChange={(e) => { const files = Array.from(e.target.files ?? []); if (files.length) addGalFiles(ci, files); }} />
                    <button type="button" onClick={() => galRef.current?.click()} className={addBtn}>
                      <ImagePlus size={13} />Upload Images
                    </button>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={addGalCat} className={addBtn}><Plus size={13} />Add Category</button>
          </Section>

          {/* ══ 9 FLOOR PLANS ══ */}
          <Section icon={<Map size={16} />} title={`Floor Plans${form.floorPlans.length ? ` (${form.floorPlans.length})` : ""}`} subtitle="Unit type and plan images — upload images per plan type" defaultOpen={false}>
            <div className="space-y-4">
              {form.floorPlans.map((fp, pi) => {
                const fpRef = React.createRef<HTMLInputElement>();
                return (
                  <div key={pi} className="bg-zinc-50 border border-zinc-100 rounded-xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <input value={fp.type} onChange={(e) => updateFPType(pi, e.target.value)} placeholder="Plan type (e.g. 2 BHK — 1400 sq ft)" className={inp} />
                      <button type="button" onClick={() => removeFP(pi)} className={rmBtn}><Trash2 size={12} /></button>
                    </div>

                    {/* Existing images */}
                    {fp.images.length > 0 && (
                      <div className="mb-2">
                        <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest mb-1.5">Existing</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {fp.images.map((img, ii) => <ImgThumb key={ii} src={img} onRemove={() => removeFPImg(pi, ii)} />)}
                        </div>
                      </div>
                    )}

                    {/* New files (name list only — no preview for floor plans) */}
                    {(fp.newFiles || []).length > 0 && (
                      <div className="mb-2 space-y-1">
                        {fp.newFiles!.map((f, ii) => (
                          <div key={ii} className="flex items-center gap-2 text-xs text-zinc-500">
                            <span className="flex-1 truncate">✓ {f.name}</span>
                            <button type="button" onClick={() => removeFPNewImg(pi, ii)} className={rmBtn}><X size={11} /></button>
                          </div>
                        ))}
                      </div>
                    )}

                    <input ref={fpRef} type="file" accept="image/*" multiple className="hidden"
                      onChange={(e) => { const files = Array.from(e.target.files ?? []); if (files.length) addFPFiles(pi, files); }} />
                    <button type="button" onClick={() => fpRef.current?.click()} className={addBtn}>
                      <ImagePlus size={13} />Upload Plan Images
                    </button>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={addFP} className={addBtn}><Plus size={13} />Add Plan Type</button>
          </Section>

          {/* ══ SUBMIT BAR ══ */}
          <div className="flex items-center justify-between pt-2 pb-10">
            <button type="button" onClick={() => navigate("/admin/projects")}
              className="px-5 py-2.5 text-sm font-medium text-zinc-500 hover:text-black border border-zinc-200 hover:border-zinc-400 rounded-xl transition-all">
              Cancel
            </button>
            <button type="submit" disabled={submitting}
              className="flex items-center gap-2.5 px-7 py-3 bg-[#DD2A1B] hover:bg-[#DD2A1B] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98]">
              {submitting
                ? <><Loader2 size={15} className="animate-spin" />{isEdit ? "Saving…" : "Creating…"}</>
                : <><Save size={15} />{isEdit ? "Save Changes" : "Create Project"}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectForm;
