import React, { useState, useEffect, useRef, useCallback } from "react";
import { createBlog, updateBlog, getBlogById } from "../../api/api";
import { useNavigate, useParams } from "react-router";
import type { Blog } from "../../api/api";
import {
  ArrowLeft,
  Save,
  Minus,
  Plus,
  ImagePlus,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  Tag,
  Search,
  Star,
  Clock,
  HelpCircle,
  PlusCircle,
  Trash2,
} from "lucide-react";

/* ─────────────────────────────────────────
   Types
───────────────────────────────────────── */
interface FaqItem {
  question: string;
  answer: string;
}

type OutputData = {
  blocks?: any[];
  [key: string]: any;
};

interface BlogFormState {
  title: string;
  content: string; // JSON stringified EditorJS OutputData
  excerpt: string;
  tldr: string;
  author: string;
  category: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
  featured: boolean;
  status: "draft" | "published";
  readingTime: number;
  faqs: FaqItem[];
  coverImageAlt: string;
  slug: string;
}

interface FieldError {
  field: string;
  message: string;
}

/* ─────────────────────────────────────────
   Parse API errors
───────────────────────────────────────── */
const parseApiError = (err: unknown): { global: string; fields: FieldError[] } => {
  const fields: FieldError[] = [];
  let global = "Something went wrong. Please try again.";

  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const response = e.response as Record<string, unknown> | undefined;
    const data = response?.data as Record<string, unknown> | undefined;
    const msg = data?.message as string | undefined;

    if (!response) {
      global = "Network error — check your connection and try again.";
    } else if (msg) {
      if (msg.includes("validation failed")) {
        const parts = msg.replace(/.*validation failed:\s*/, "").split(",");
        parts.forEach((part) => {
          const idx = part.indexOf(":");
          if (idx !== -1) {
            const field = part.slice(0, idx).trim().split(".").pop() || "";
            const message = part.slice(idx + 1).trim();
            fields.push({ field, message });
          }
        });
        global = "Please fix the highlighted fields below.";
      } else if (msg.includes("E11000") || msg.toLowerCase().includes("duplicate")) {
        global = "A blog with this title already exists — please use a different title.";
        fields.push({ field: "title", message: "This title is already taken." });
      } else if (msg.toLowerCase().includes("not found")) {
        global = "Blog not found. It may have been deleted.";
      } else {
        global = msg;
      }
    }
  }

  return { global, fields };
};

/* ─────────────────────────────────────────
   Styled primitives
───────────────────────────────────────── */
const inputBase =
  "w-full px-4 py-3 bg-white border rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none transition-all duration-200";
const inputNormal = `${inputBase} border-zinc-200 focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10`;
const inputErr = `${inputBase} border-red-400 bg-red-50/30 focus:border-red-500 focus:ring-2 focus:ring-red-400/10`;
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
      <span className="text-[#e63946]">{icon}</span>
      <h2 className="text-sm font-semibold text-zinc-700 tracking-wide">{title}</h2>
    </div>
    <div className="space-y-5">{children}</div>
  </div>
);

/* ─────────────────────────────────────────
   Inline field error
───────────────────────────────────────── */
const FieldHint: React.FC<{ message?: string }> = ({ message }) =>
  message ? (
    <p className="flex items-center gap-1.5 text-[#DD2A1B] text-xs mt-1.5 font-medium">
      <AlertCircle size={11} />
      {message}
    </p>
  ) : null;

/* ─────────────────────────────────────────
   EditorJS Component
───────────────────────────────────────── */
interface EditorJSComponentProps {
  value?: string;
  onChange: (value: string) => void;
  hasError?: boolean;
}

const EditorJSComponent: React.FC<EditorJSComponentProps> = ({ value, onChange, hasError }) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const isInitialized = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!holderRef.current || isInitialized.current || typeof window === "undefined") return;

    let initialData: any;
    try {
      initialData = value ? JSON.parse(value) : undefined;
    } catch {
      initialData = undefined;
    }

    let isCancelled = false;

    Promise.all([
      import("@editorjs/editorjs"),
      import("editorjs-text-color-plugin"),
      import("@editorjs/header"),
      import("@editorjs/list"),
      import("@editorjs/paragraph"),
      import("@editorjs/quote"),
      import("@editorjs/code"),
      import("@editorjs/inline-code"),
      import("@editorjs/delimiter"),
      import("@editorjs/embed"),
      import("@editorjs/table"),
      import("@editorjs/image"),
    ]).then(
      ([
        { default: EditorJS },
        { default: ColorPlugin },
        { default: Header },
        { default: List },
        { default: Paragraph },
        { default: Quote },
        { default: Code },
        { default: InlineCode },
        { default: Delimiter },
        { default: Embed },
        { default: Table },
        { default: ImageTool },
      ]) => {
        if (isCancelled || !holderRef.current) return;
        isInitialized.current = true;

        const editor = new EditorJS({
          holder: holderRef.current,
          inlineToolbar: true,
          placeholder: "Start writing your blog post… Press Tab to see all blocks",
          data: initialData,
          tools: {
            header: { class: Header as any },
            list: { class: List as any, inlineToolbar: true, shortcut: "CMD+SHIFT+L" },
            paragraph: {
              class: Paragraph as any,
              inlineToolbar: true,
            },
            quote: { class: Quote as any, inlineToolbar: true, shortcut: "CMD+SHIFT+O" },
            code: { class: Code as any, shortcut: "CMD+SHIFT+C" },
            inlineCode: { class: InlineCode as any, shortcut: "CMD+SHIFT+M" },
            delimiter: Delimiter as any,
            embed: {
              class: Embed as any,
              config: { services: { youtube: true, twitter: true, codepen: true } },
            },
            color: {
              class: ColorPlugin as any,
              config: {
                colorCollections: [
                  "#EC7878", "#9C27B0", "#673AB7", "#3F51B5",
                  "#0070FF", "#03A9F4", "#00BCD4", "#4CAF50",
                  "#8BC34A", "#CDDC39", "#FFEB3B", "#FF9800",
                  "#FF5722", "#FF0000", "#000000", "#6c6c6c",
                ],
                defaultColor: "#0070FF",
                type: "text",
                customPicker: true,
              },
            },
            table: {
              class: Table as any,
              inlineToolbar: true,
              config: {
                rows: 2,
                cols: 3,
              },
            },
            marker: {
              class: ColorPlugin as any,
              config: {
                defaultColor: "#FFBF00",
                type: "marker",
                customPicker: true,
              },
            },
            image: {
              class: ImageTool as any,
              inlineToolbar: true,
              config: {
                features: {
                  stretch: true,
                  border: true,
                  background: true,
                  caption: true,
                },
                uploader: {
                  async uploadByFile(file: File) {
                    const formData = new FormData();
                    formData.append("image", file);

                    const res = await fetch(
                      `${import.meta.env.VITE_API_BASE_URL || "/api"}/upload`,
                      { method: "POST", body: formData }
                    );

                    return await res.json();
                  },
                },
              },
            },
          },
          onChange: async () => {
            try {
              const output = await editor.save();
              onChangeRef.current(JSON.stringify(output));
            } catch {
              // ignore save errors during unmount
            }
          },
        });

        editorRef.current = editor;
      }
    );

    return () => {
      isCancelled = true;
      if (editorRef.current && typeof editorRef.current.destroy === "function") {
        editorRef.current.destroy();
        editorRef.current = null;
        isInitialized.current = false;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`min-h-[420px] border rounded-xl bg-white transition-all duration-200
        ${hasError
          ? "border-red-400 ring-2 ring-red-400/10"
          : "border-zinc-200 focus-within:border-[#e63946] focus-within:ring-2 focus-within:ring-[#e63946]/10"
        }`}
    >
      <div className="px-2 py-3" ref={holderRef} />
      <div className="px-5 pb-3 flex items-center gap-1.5">
        <span className="text-[10px] text-zinc-300 font-medium tracking-wide">
          Powered by Editor.js · Click + to add blocks
        </span>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   Helper — extract plain text from EditorJS JSON
───────────────────────────────────────── */
const extractTextFromEditorContent = (jsonString: string): string => {
  try {
    const parsed: OutputData = JSON.parse(jsonString);
    return (parsed.blocks || [])
      .map((block: any) => {
        if (block.data?.text) return block.data.text;
        if (Array.isArray(block.data?.items)) return block.data.items.join(" ");
        if (block.data?.code) return block.data.code;
        if (block.data?.caption) return block.data.caption;
        return "";
      })
      .filter(Boolean)
      .join(" ");
  } catch {
    return jsonString;
  }
};

/* ─────────────────────────────────────────
   Main Component
───────────────────────────────────────── */
const BlogForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [form, setForm] = useState<BlogFormState>({
    title: "",
    content: "",
    excerpt: "",
    tldr: "",
    author: "",
    category: "",
    tags: "",
    metaTitle: "",
    metaDescription: "",
    featured: false,
    status: "published",
    readingTime: 0,
    faqs: [],
    coverImageAlt: "",
    slug: "",
  });

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [readingTimeOverridden, setRTOverride] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fe = (field: string) => fieldErrors.find((e) => e.field === field)?.message;

  /* ── Fetch in edit mode ── */
  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        setFetchLoading(true);
        const res = await getBlogById(id);
        const blog: Blog = res.data.data;
        setForm({
          title: blog.title,
          content: blog.content,
          excerpt: blog.excerpt || "",
          tldr: blog.tldr || "",
          author: blog.author || "",
          category: blog.category || "",
          tags: blog.tags?.join(", ") || "",
          metaTitle: blog.metaTitle || "",
          metaDescription: blog.metaDescription || "",
          featured: blog.featured || false,
          status: blog.status,
          readingTime: blog.readingTime || 0,
          faqs: Array.isArray(blog.faqs) ? blog.faqs : [],
          coverImageAlt: blog.coverImageAlt || "",
          slug: blog.slug || "",
        });
        setPreview(blog.coverImage || "");
        if (blog.readingTime) setRTOverride(true);
      } catch (err) {
        setGlobalError(parseApiError(err).global);
      } finally {
        setFetchLoading(false);
      }
    })();
  }, [id]);

  /* ── Cleanup blob URL ── */
  useEffect(
    () => () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  /* ── Auto reading time ── */
  useEffect(() => {
    if (!readingTimeOverridden && form.content) {
      const plainText = extractTextFromEditorContent(form.content);
      const words = plainText.trim().split(/\s+/).filter(Boolean).length;
      setForm((p) => ({ ...p, readingTime: Math.max(1, Math.ceil(words / 200)) }));
    }
  }, [form.content, readingTimeOverridden]);

  /* ── Editor content change handler ── */
  const handleEditorChange = useCallback((value: string) => {
    setForm((p) => ({ ...p, content: value }));
    setFieldErrors((prev) => prev.filter((fe) => fe.field !== "content"));
  }, []);

  /* ── Input handler ── */
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setFieldErrors((prev) => prev.filter((fe) => fe.field !== name));
    if (type === "checkbox") {
      setForm({ ...form, [name]: (e.target as HTMLInputElement).checked });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  /* ── Reading time controls ── */
  const incRT = () => {
    setRTOverride(true);
    setForm((p) => ({ ...p, readingTime: Math.min(p.readingTime + 1, 120) }));
  };
  const decRT = () => {
    setRTOverride(true);
    setForm((p) => ({ ...p, readingTime: Math.max(p.readingTime - 1, 1) }));
  };
  const resetRT = () => {
    setRTOverride(false);
    const plainText = extractTextFromEditorContent(form.content);
    const words = plainText.trim().split(/\s+/).filter(Boolean).length;
    setForm((p) => ({ ...p, readingTime: Math.max(1, Math.ceil(words / 200)) }));
  };

  /* ── FAQ handlers ── */
  const addFaq = () => {
    setForm((p) => ({ ...p, faqs: [...p.faqs, { question: "", answer: "" }] }));
  };

  const removeFaq = (index: number) => {
    setForm((p) => ({ ...p, faqs: p.faqs.filter((_, i) => i !== index) }));
    // Clear errors for removed FAQ and shift higher indices down
    setFieldErrors((prev) =>
      prev
        .filter((e) => e.field !== `faq_${index}_question` && e.field !== `faq_${index}_answer`)
        .map((e) => {
          const match = e.field.match(/^faq_(\d+)_(question|answer)$/);
          if (match) {
            const i = parseInt(match[1]);
            if (i > index) {
              return { ...e, field: `faq_${i - 1}_${match[2]}` };
            }
          }
          return e;
        })
    );
  };

  const updateFaq = (index: number, field: "question" | "answer", value: string) => {
    setForm((p) => ({
      ...p,
      faqs: p.faqs.map((faq, i) => (i === index ? { ...faq, [field]: value } : faq)),
    }));
    setFieldErrors((prev) => prev.filter((e) => e.field !== `faq_${index}_${field}`));
  };

  /* ── Submit ── */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setGlobalError(null);
    setFieldErrors([]);
    setSuccessMsg(null);

    const clientErrors: FieldError[] = [];
    if (!form.title.trim()) clientErrors.push({ field: "title", message: "Title is required." });
    if (!form.author.trim()) clientErrors.push({ field: "author", message: "Author is required." });

    try {
      const parsed: OutputData = JSON.parse(form.content);
      if (!parsed.blocks || parsed.blocks.length === 0) {
        clientErrors.push({ field: "content", message: "Content cannot be empty." });
      }
    } catch {
      clientErrors.push({ field: "content", message: "Content is invalid." });
    }

    if (form.excerpt.length > 300)
      clientErrors.push({ field: "excerpt", message: "Excerpt must not exceed 300 characters." });

    if (form.tldr.length > 500)
      clientErrors.push({ field: "tldr", message: "TL;DR must not exceed 500 characters." });

    // FAQ validation: reject partially filled FAQs
    form.faqs.forEach((faq, index) => {
      const hasQuestion = faq.question.trim().length > 0;
      const hasAnswer = faq.answer.trim().length > 0;
      if (hasQuestion && !hasAnswer) {
        clientErrors.push({
          field: `faq_${index}_answer`,
          message: "Answer is required when a question is provided.",
        });
      }
      if (!hasQuestion && hasAnswer) {
        clientErrors.push({
          field: `faq_${index}_question`,
          message: "Question is required when an answer is provided.",
        });
      }
    });

    if (clientErrors.length) {
      setFieldErrors(clientErrors);
      setGlobalError("Please fix the highlighted fields below.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setLoading(true);

      // Filter completely empty FAQs before submitting
      const filteredFaqs = form.faqs.filter(
        (faq) => faq.question.trim() || faq.answer.trim()
      );

      const payload = {
        ...form,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        faqs: filteredFaqs,
        coverImage: coverFile || undefined,
      };

      if (isEditMode && id) {
        await updateBlog(id, payload);
        setSuccessMsg("Blog updated successfully!");
      } else {
        // @ts-ignore
        await createBlog(payload);
        setSuccessMsg("Blog published successfully!");
      }

      setTimeout(() => navigate("/admin/blogs"), 1200);
    } catch (err) {
      const { global, fields } = parseApiError(err);
      setGlobalError(global);
      setFieldErrors(fields);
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
          <p className="text-sm">Loading blog data…</p>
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
            onClick={() => navigate("/admin/blogs")}
            className="flex items-center gap-2 text-zinc-400 hover:text-black text-sm transition-colors font-medium"
          >
            <ArrowLeft size={15} />
            All Blogs
          </button>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
              {isEditMode ? "Editing post" : "New post"}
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
            {isEditMode ? "Edit Blog Post" : "Create New Post"}
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            {isEditMode
              ? "Update the fields below and save your changes."
              : "Fill in the details below to publish a new blog post."}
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
              className="text-[#DD2A1B]/70 hover:text-[#DD2A1B] transition-colors"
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
          {/* ── Core Content ── */}
          <Section icon={<FileText size={16} />} title="Core Content">
            <div>
              <label className={labelClass}>Title *</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter a compelling post title…"
                className={fe("title") ? inputErr : inputNormal}
              />
              <FieldHint message={fe("title")} />
            </div>

            <div>
              <label className={labelClass}>Author *</label>
              <input
                name="author"
                value={form.author}
                onChange={handleChange}
                placeholder="Full name of the author…"
                className={fe("author") ? inputErr : inputNormal}
              />
              <FieldHint message={fe("author")} />
            </div>

            <div>
              <label className={labelClass}>Excerpt</label>
              <textarea
                name="excerpt"
                value={form.excerpt}
                onChange={handleChange}
                placeholder="A short summary shown in listings…"
                rows={3}
                className={inputNormal}
              />
              <p
                className={`text-xs mt-1.5 ${form.excerpt.length > 300 ? "text-red-500 font-medium" : "text-zinc-400"}`}
              >
                {form.excerpt.length} / 300 characters
              </p>
              <FieldHint message={fe("excerpt")} />
            </div>

            <div>
              <label className={labelClass}>TL;DR / Quick Summary</label>
              <textarea
                name="tldr"
                value={form.tldr}
                onChange={handleChange}
                placeholder="A quick summary of the blog post…"
                rows={3}
                className={inputNormal}
              />
              <p
                className={`text-xs mt-1.5 ${form.tldr.length > 500 ? "text-red-500 font-medium" : "text-zinc-400"}`}
              >
                {form.tldr.length} / 500 characters
              </p>
              <FieldHint message={fe("tldr")} />
            </div>

            {/* ── Editor.js ── */}
            <div>
              <label className={labelClass}>Blog Content *</label>
              <EditorJSComponent
                value={form.content}
                onChange={handleEditorChange}
                hasError={Boolean(fe("content"))}
              />
              <FieldHint message={fe("content")} />
            </div>
          </Section>

          {/* ── Cover Image ── */}
          <Section icon={<ImagePlus size={16} />} title="Cover Image">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setCoverFile(file);
                setPreview(URL.createObjectURL(file));
              }}
            />

            {preview ? (
              <div className="relative group rounded-xl overflow-hidden border border-zinc-200">
                <img src={preview} alt="Cover preview" className="w-full max-h-60 object-cover" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-white text-black text-xs font-semibold rounded-lg hover:bg-zinc-100 transition"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreview("");
                      setCoverFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="px-4 py-2 bg-[#DD2A1B] text-white text-xs font-semibold rounded-lg hover:bg-[#DD2A1B] transition"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-zinc-200 rounded-xl py-10 flex flex-col items-center gap-3 hover:border-[#DD2A1B] hover:bg-red-50/30 transition-all group"
              >
                <div className="w-10 h-10 rounded-full bg-zinc-100 group-hover:bg-red-100 flex items-center justify-center transition-colors">
                  <ImagePlus
                    size={18}
                    className="text-zinc-400 group-hover:text-[#DD2A1B] transition-colors"
                  />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-zinc-600">Click to upload cover image</p>
                  <p className="text-xs text-zinc-400 mt-0.5">PNG, JPG, WebP — up to 10 MB</p>
                </div>
              </button>
            )}

            <div className="mt-4">
              <label className={labelClass}>Cover Image Alt Text</label>
              <input
                name="coverImageAlt"
                value={form.coverImageAlt}
                onChange={handleChange}
                placeholder="Describe the image for SEO and accessibility…"
                className={fe("coverImageAlt") ? inputErr : inputNormal}
              />
              <p className={`text-xs mt-1.5 ${form.coverImageAlt.length > 150 ? "text-red-500 font-medium" : "text-zinc-400"}`}>
                {form.coverImageAlt.length} / 150 characters
              </p>
              <FieldHint message={fe("coverImageAlt")} />
            </div>
          </Section>

          {/* ── Reading Time ── */}
          <Section icon={<Clock size={16} />} title="Reading Time">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={`${labelClass} mb-0`}>Estimated Read</label>
                {readingTimeOverridden && (
                  <button
                    type="button"
                    onClick={resetRT}
                    className="text-xs text-[#DD2A1B]/60 hover:text-[#DD2A1B] font-medium transition-colors"
                  >
                    ↺ Reset to auto
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg">⏱️</span>
                  {form.readingTime > 0 ? (
                    <span className="text-sm font-semibold text-[#0f0f0f]">
                      {form.readingTime} {form.readingTime === 1 ? "minute" : "minutes"} read
                      {readingTimeOverridden && (
                        <span className="ml-2 text-xs text-zinc-400 font-normal">(manual)</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-sm text-zinc-400">Add content to auto-calculate</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={decRT}
                    disabled={form.readingTime <= 1}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <Minus size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={incRT}
                    disabled={form.readingTime >= 120}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
              <p className="text-zinc-400 text-xs mt-1.5">
                Auto-calculated at 200 words/min · use +/− to override
              </p>
            </div>
          </Section>

          {/* ── FAQs ── */}
          <Section icon={<HelpCircle size={16} />} title="FAQs">
            {form.faqs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center border-2 border-dashed border-zinc-100 rounded-xl">
                <div className="w-10 h-10 rounded-full bg-zinc-50 flex items-center justify-center mb-3">
                  <HelpCircle size={18} className="text-zinc-300" />
                </div>
                <p className="text-sm font-medium text-zinc-400">No FAQs yet</p>
                <p className="text-xs text-zinc-300 mt-0.5">
                  Add questions readers commonly ask about this post
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {form.faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="relative border border-zinc-100 rounded-xl p-4 bg-zinc-50/50 group"
                  >
                    {/* Header row */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-zinc-400 uppercase tracking-[0.15em]">
                        <span className="w-4 h-4 rounded-full bg-[#DD2A1B]/10 text-[#DD2A1B] flex items-center justify-center text-[9px] font-bold">
                          {index + 1}
                        </span>
                        FAQ {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFaq(index)}
                        className="flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-[#DD2A1B] transition-colors opacity-0 group-hover:opacity-100"
                        aria-label={`Remove FAQ ${index + 1}`}
                      >
                        <Trash2 size={12} />
                        Remove
                      </button>
                    </div>

                    {/* Question */}
                    <div className="mb-3">
                      <label className={labelClass}>Question</label>
                      <input
                        value={faq.question}
                        onChange={(e) => updateFaq(index, "question", e.target.value)}
                        placeholder="e.g. How long does shipping take?"
                        className={fe(`faq_${index}_question`) ? inputErr : inputNormal}
                      />
                      <FieldHint message={fe(`faq_${index}_question`)} />
                    </div>

                    {/* Answer */}
                    <div>
                      <label className={labelClass}>Answer</label>
                      <textarea
                        value={faq.answer}
                        onChange={(e) => updateFaq(index, "answer", e.target.value)}
                        placeholder="Provide a clear, helpful answer…"
                        rows={3}
                        className={fe(`faq_${index}_answer`) ? inputErr : inputNormal}
                      />
                      <FieldHint message={fe(`faq_${index}_answer`)} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add FAQ button */}
            <button
              type="button"
              onClick={addFaq}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-zinc-200 rounded-xl text-sm font-medium text-zinc-500 hover:border-[#DD2A1B] hover:text-[#DD2A1B] hover:bg-red-50/30 transition-all group"
            >
              <PlusCircle size={15} className="group-hover:text-[#DD2A1B] transition-colors" />
              Add FAQ
            </button>

            {form.faqs.length > 0 && (
              <p className="text-zinc-400 text-xs -mt-1">
                {form.faqs.length} FAQ{form.faqs.length !== 1 ? "s" : ""} · Empty FAQs are
                automatically removed on save
              </p>
            )}
          </Section>

          {/* ── Taxonomy ── */}
          <Section icon={<Tag size={16} />} title="Taxonomy">
            <div>
              <label className={labelClass}>Category</label>
              <input
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="e.g. Technology, Design, Business…"
                className={inputNormal}
              />
            </div>
            <div>
              <label className={labelClass}>Tags</label>
              <input
                name="tags"
                value={form.tags}
                onChange={handleChange}
                placeholder="react, webdev, tutorial"
                className={inputNormal}
              />
              <p className="text-zinc-400 text-xs mt-1.5">Comma-separated values</p>
            </div>
          </Section>

          {/* ── SEO ── */}
          <Section icon={<Search size={16} />} title="SEO & Meta">
            <div>
              <label className={labelClass}>Meta Title</label>
              <input
                name="metaTitle"
                value={form.metaTitle}
                onChange={handleChange}
                placeholder="SEO-optimised title (max 60 chars)"
                maxLength={60}
                className={inputNormal}
              />
              <div className="flex justify-between mt-1.5">
                <p className="text-zinc-400 text-xs">Shown in search engine results</p>
                <p
                  className={`text-xs font-medium ${form.metaTitle.length > 55 ? "text-amber-500" : "text-zinc-400"}`}
                >
                  {form.metaTitle.length}/60
                </p>
              </div>
            </div>
            <div>
              <label className={labelClass}>Meta Description</label>
              <textarea
                name="metaDescription"
                value={form.metaDescription}
                onChange={handleChange}
                placeholder="Brief description for search results (max 160 chars)"
                maxLength={160}
                rows={3}
                className={inputNormal}
              />
              <div className="flex justify-between mt-1.5">
                <p className="text-zinc-400 text-xs">Shown below the title in search results</p>
                <p
                  className={`text-xs font-medium ${form.metaDescription.length > 145 ? "text-amber-500" : "text-zinc-400"}`}
                >
                  {form.metaDescription.length}/160
                </p>
              </div>
            </div>
            <div>
              <label className={labelClass}>Custom Slug (Optional)</label>
              <input
                name="slug"
                value={form.slug}
                onChange={handleChange}
                placeholder="e.g. my-custom-blog-post"
                className={fe("slug") ? inputErr : inputNormal}
              />
              <div className="flex justify-between mt-1.5">
                <p className="text-zinc-400 text-xs">Leave blank to auto-generate from title</p>
              </div>
              <FieldHint message={fe("slug")} />
            </div>
          </Section>

          {/* ── Publishing ── */}
          <Section icon={<Star size={16} />} title="Publishing Options">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-zinc-700">Feature this post</p>
                <p className="text-xs text-zinc-400 mt-0.5">Pinned to the top of the homepage</p>
              </div>
              <div
                onClick={() => setForm((p) => ({ ...p, featured: !p.featured }))}
                className={`relative w-11 h-6 rounded-full cursor-pointer transition-colors duration-200 ${form.featured ? "bg-[#DD2A1B]" : "bg-zinc-200"
                  }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${form.featured ? "translate-x-5" : "translate-x-0"
                    }`}
                />
              </div>
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-zinc-700">Publish Status</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {form.status === "draft"
                    ? "Saved as draft (not visible publicly)"
                    : "Published and visible to users"}
                </p>
              </div>
              <div
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    status: p.status === "published" ? "draft" : "published",
                  }))
                }
                className={`relative w-11 h-6 rounded-full cursor-pointer transition-colors duration-200 ${form.status === "published" ? "bg-[#DD2A1B]" : "bg-zinc-200"
                  }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${form.status === "published" ? "translate-x-5" : "translate-x-0"
                    }`}
                />
              </div>
            </label>
          </Section>

          {/* ── Action bar ── */}
          <div className="flex items-center justify-between pt-2 pb-10">
            <button
              type="button"
              onClick={() => navigate("/admin/blogs")}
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
                <>
                  <Loader2 size={15} className="animate-spin" />
                  {isEditMode ? "Saving…" : "Publishing…"}
                </>
              ) : (
                <>
                  <Save size={15} />
                  {isEditMode
                    ? "Save Changes"
                    : form.status === "draft"
                      ? "Save as Draft"
                      : "Publish Post"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlogForm;