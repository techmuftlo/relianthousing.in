import React, { useEffect, useState } from "react";
import { createCareer, updateCareer, getCareerById } from "../../api/api";
import { useNavigate, useParams } from "react-router";
import type { Career } from "../../api/api";
import {
    ArrowLeft,
    Save,
    Loader2,
    Plus,
    Trash2,
    AlertCircle,
    CheckCircle2,
    Briefcase,
    MapPin,
    Clock,
    IndianRupee,
    LayoutList,
    X,
} from "lucide-react";

/* ─────────────────────────────
   Types
───────────────────────────── */
interface SectionType {
    heading: string;
    content: string;
}

interface FieldError {
    field: string;
    message: string;
}

/* ─────────────────────────────
   Styled primitives
───────────────────────────── */
const inputBase =
    "w-full px-4 py-3 bg-white border rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none transition-all duration-200";

const inputNormal = `${inputBase} border-zinc-200 focus:border-[#DD2A1B] focus:ring-2 focus:ring-[#DD2A1B]/10`;
const inputErr = `${inputBase} border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-2 focus:ring-red-400/10`;

const labelClass =
    "block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-2";

/* ─────────────────────────────
   Section card
───────────────────────────── */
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

/* ─────────────────────────────
   Inline field error
───────────────────────────── */
const FieldHint: React.FC<{ message?: string }> = ({ message }) =>
    message ? (
        <p className="flex items-center gap-1.5 text-[#DD2A1B] text-xs mt-1.5 font-medium">
            <AlertCircle size={11} />
            {message}
        </p>
    ) : null;

/* ─────────────────────────────
   Job type options
───────────────────────────── */
const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Remote", "Hybrid"];

/* ─────────────────────────────
   Component
───────────────────────────── */
const CareerForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const isEdit = Boolean(id);

    const [form, setForm] = useState({
        title: "",
        type: "",
        salary: "",
        experience: "",
        location: "",
        description: "",
    });

    const [sections, setSections] = useState<SectionType[]>([
        { heading: "", content: "" },
    ]);

    const [loading, setLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(false);
    const [globalError, setGlobalError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const fe = (field: string) => fieldErrors.find((e) => e.field === field)?.message;

    /* ── Fetch (edit mode) ── */
    useEffect(() => {
        if (!id) return;
        (async () => {
            try {
                setFetchLoading(true);
                const res = await getCareerById(id);
                const job: Career = res.data.data;
                setForm({
                    title: job.title,
                    type: job.type,
                    salary: job.salary,
                    experience: job.experience,
                    location: job.location,
                    description: job.description,
                });
                setSections(
                    job.sections.map((s) => ({
                        heading: s.heading,
                        content: Array.isArray(s.content) ? s.content.join("\n") : s.content,
                    }))
                );
            } catch {
                setGlobalError("Failed to load job. Please try again.");
            } finally {
                setFetchLoading(false);
            }
        })();
    }, [id]);

    /* ── Handlers ── */
    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;
        setFieldErrors((prev) => prev.filter((fe) => fe.field !== name));
        setForm({ ...form, [name]: value });
    };

    const updateSection = (index: number, field: keyof SectionType, value: string) => {
        const updated = [...sections];
        updated[index] = { ...updated[index], [field]: value };
        setSections(updated);
    };

    const addSection = () => setSections([...sections, { heading: "", content: "" }]);

    const removeSection = (i: number) => setSections(sections.filter((_, idx) => idx !== i));

    /* ── Submit ── */
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) return;
        setGlobalError(null);
        setFieldErrors([]);
        setSuccessMsg(null);

        // Client-side validation
        const clientErrors: FieldError[] = [];
        if (!form.title.trim()) clientErrors.push({ field: "title", message: "Title is required." });
        if (!form.type.trim()) clientErrors.push({ field: "type", message: "Job type is required." });
        if (!form.location.trim()) clientErrors.push({ field: "location", message: "Location is required." });
        if (!form.description.trim()) clientErrors.push({ field: "description", message: "Description is required." });

        if (clientErrors.length) {
            setFieldErrors(clientErrors);
            setGlobalError("Please fix the highlighted fields below.");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        try {
            setLoading(true);
            const payload = {
                ...form,
                sections: sections
                    .filter((s) => s.heading || s.content)
                    .map((s) => ({
                        heading: s.heading,
                        content: s.content.includes("\n")
                            ? s.content.split("\n").filter(Boolean)
                            : s.content,
                    })),
            };

            if (isEdit && id) {
                await updateCareer(id, payload);
                setSuccessMsg("Job updated successfully!");
            } else {
                await createCareer(payload);
                setSuccessMsg("Job posted successfully!");
            }

            setTimeout(() => navigate("/admin/career"), 1200);
        } catch {
            setGlobalError("Failed to save job. Please try again.");
            window.scrollTo({ top: 0, behavior: "smooth" });
        } finally {
            setLoading(false);
        }
    };

    /* ── Loading state ── */
    if (fetchLoading) {
        return (
            <div
                style={{ fontFamily: "'DM Sans', sans-serif" }}
                className="p-8 min-h-screen bg-[#f9f9f9] flex items-center justify-center"
            >
                <div className="flex flex-col items-center gap-3 text-zinc-400">
                    <Loader2 size={28} className="animate-spin text-[#DD2A1B]" />
                    <p className="text-sm">Loading job data…</p>
                </div>
            </div>
        );
    }

    /* ── Render ── */
    return (
        <div
            style={{ fontFamily: "'DM Sans', sans-serif" }}
            className="min-h-screen bg-[#f9f9f9] mt-12 lg:mt-0"
        >
            {/* Sticky top bar */}
            <div className="bg-white border-b border-zinc-100 sticky top-0 z-10 backdrop-blur-sm">
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate("/admin/career")}
                        className="flex items-center gap-2 text-zinc-400 cursor-pointer hover:text-black text-sm transition-colors font-medium"
                    >
                        <ArrowLeft size={15} />
                        All Careers
                    </button>
                    <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
                        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
                            {isEdit ? "Editing job" : "New job"}
                        </span>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-6 py-8">

                {/* Page heading */}
                <div className="mb-7">
                    <h1
                        style={{ fontFamily: "'Playfair Display', serif" }}
                        className="text-3xl font-bold text-[#0f0f0f] tracking-tight"
                    >
                        {isEdit ? "Edit Job Opening" : "Post a New Job"}
                    </h1>
                    <p className="text-zinc-400 text-sm mt-1">
                        {isEdit
                            ? "Update the fields below and save your changes."
                            : "Fill in the details below to publish a new job opening."}
                    </p>
                </div>

                {/* Global error */}
                {globalError && (
                    <div className="mb-6 flex items-start gap-3 px-4 py-3.5 bg-red-50 border border-red-200 rounded-xl text-sm">
                        <AlertCircle size={16} className="text-[#DD2A1B] mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="font-semibold text-[#DD2A1B]">Submission failed</p>
                            <p className="text-[#DD2A1B] mt-0.5">{globalError}</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setGlobalError(null)}
                            className="text-[#DD2A1B]/70 hover:text-[#DD2A1B] cursor-pointer transition-colors"
                        >
                            <X size={15} />
                        </button>
                    </div>
                )}

                {/* Success */}
                {successMsg && (
                    <div className="mb-6 flex items-center gap-3 px-4 py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-600 text-sm font-medium">
                        <CheckCircle2 size={16} />
                        {successMsg}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">

                    {/* ── Job Details ── */}
                    <Section icon={<Briefcase size={16} />} title="Job Details">
                        <div>
                            <label className={labelClass}>Job Title *</label>
                            <input
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                placeholder="e.g. Senior React Developer…"
                                className={fe("title") ? inputErr : inputNormal}
                            />
                            <FieldHint message={fe("title")} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Job Type *</label>
                                <select
                                    name="type"
                                    value={form.type}
                                    onChange={handleChange}
                                    className={`${fe("type") ? inputErr : inputNormal} cursor-pointer`}
                                >
                                    <option value="">Select a type…</option>
                                    {JOB_TYPES.map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                                <FieldHint message={fe("type")} />
                            </div>

                            <div>
                                <label className={labelClass}>Salary / Range</label>
                                <div className="relative">
                                    <IndianRupee
                                        size={14}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                    />
                                    <input
                                        name="salary"
                                        value={form.salary}
                                        onChange={handleChange}
                                        placeholder="e.g. ₹8L – ₹12L / year"
                                        className={`${inputNormal} pl-9`}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>Location *</label>
                                <div className="relative">
                                    <MapPin
                                        size={14}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                    />
                                    <input
                                        name="location"
                                        value={form.location}
                                        onChange={handleChange}
                                        placeholder="e.g. Mumbai, Delhi or Remote"
                                        className={`${fe("location") ? inputErr : inputNormal} pl-9`}
                                    />
                                </div>
                                <FieldHint message={fe("location")} />
                            </div>

                            <div>
                                <label className={labelClass}>Experience Required</label>
                                <div className="relative">
                                    <Clock
                                        size={14}
                                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                    />
                                    <input
                                        name="experience"
                                        value={form.experience}
                                        onChange={handleChange}
                                        placeholder="e.g. 2–4 years"
                                        className={`${inputNormal} pl-9`}
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className={labelClass}>Job Description *</label>
                            <textarea
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Provide a compelling overview of the role, team structure, and what the candidate will be working on…"
                                rows={5}
                                className={fe("description") ? inputErr : inputNormal}
                            />
                            <FieldHint message={fe("description")} />
                        </div>
                    </Section>

                    {/* ── Sections ── */}
                    <Section icon={<LayoutList size={16} />} title="Job Sections">
                        <p className="text-xs text-zinc-400 -mt-2">
                            Add structured sections like "Responsibilities", "Requirements", or "Benefits". Each line in the content becomes a bullet point.
                        </p>

                        <div className="space-y-4">
                            {sections.map((sec, i) => (
                                <div
                                    key={i}
                                    className="relative border border-zinc-100 rounded-xl p-4 bg-zinc-50/50 space-y-3 group"
                                >
                                    {/* Section number */}
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[11px] font-bold text-zinc-300 tracking-widest">
                                            SECTION #{String(i + 1).padStart(2, "0")}
                                        </span>
                                        {sections.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeSection(i)}
                                                className="w-7 h-7 flex items-center justify-center rounded-lg text-zinc-300 hover:bg-red-50 hover:text-[#DD2A1B] border border-transparent hover:border-red-100 transition-all"
                                                title="Remove section"
                                            >
                                                <Trash2 size={13} />
                                            </button>
                                        )}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Heading</label>
                                        <input
                                            placeholder="e.g. What You'll Do"
                                            value={sec.heading}
                                            onChange={(e) => updateSection(i, "heading", e.target.value)}
                                            className={inputNormal}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>Content</label>
                                        <textarea
                                            placeholder={"Each line becomes a bullet point:\n• Build scalable features\n• Work with cross-functional teams"}
                                            value={sec.content}
                                            onChange={(e) => updateSection(i, "content", e.target.value)}
                                            rows={5}
                                            className={inputNormal}
                                        />
                                        <p className="text-zinc-400 text-xs mt-1.5">
                                            One item per line — each line renders as a bullet point
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={addSection}
                            className="flex items-center cursor-pointer gap-2 text-sm font-semibold text-[#DD2A1B] hover:text-[#DD2A1B]/80 transition-colors px-3 py-2 rounded-xl hover:bg-red-50 border border-transparent hover:border-red-100"
                        >
                            <Plus size={14} />
                            Add Section
                        </button>
                    </Section>

                    {/* ── Action bar ── */}
                    <div className="flex items-center justify-between pt-2 pb-10">
                        <button
                            type="button"
                            onClick={() => navigate("/admin/career")}
                            className="px-5 py-2.5 cursor-pointer text-sm font-medium text-zinc-500 hover:text-black border border-zinc-200 hover:border-zinc-400 rounded-xl transition-all"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center cursor-pointer gap-2.5 px-7 py-3 bg-[#DD2A1B] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98]"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={15} className="animate-spin" />
                                    {isEdit ? "Saving…" : "Posting…"}
                                </>
                            ) : (
                                <>
                                    <Save size={15} />
                                    {isEdit ? "Save Changes" : "Post Job"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CareerForm;
