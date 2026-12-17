import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { getFormResponses, exportFormResponsesAPI, retryCrmDelivery } from "../../api/api";
import {
  Calendar, Tag, User, Phone, Mail, MessageSquare,
  FileText, Download, Map, Inbox, Layers, Search, FileSpreadsheet,
  Coins, Building2, ClipboardList
} from "lucide-react";

import type { FormResponse } from "../../api/api";
import type { NotificationTarget, CrmDeliveryState } from "../../lib/crmDelivery";

/* ─────────────────────────────────────────
   Config
───────────────────────────────────────── */
const FORM_LABELS: Record<string, string> = {
  leadGenModal: "Lead Gen Modal",
  leadGenPopup: "Lead Gen Popup",
  contactSiteVisit: "Site Visit",
  floorPlanUnlock: "Floor Plan",
  brochureDownload: "Brochure",
  footerEnquiry: "Footer Enquiry",
  "customer-inquiry": "Customer Inquiry",
  "vendor-registration": "Vendor Registration",
  "channel-partner-registration": "Channel Partner",
  jobApplication: "Job Application"
};

const formTypes = [
  "leadGenModal",
  "contactSiteVisit",
  "floorPlanUnlock",
  "brochureDownload",
  "footerEnquiry",
  "customer-inquiry",
  "vendor-registration",
  "channel-partner-registration",
  "jobApplication"
];

const DATA_ICONS: Record<string, React.ReactNode> = {
  name: <User size={10} />,
  phone: <Phone size={10} />,
  mobile: <Phone size={10} />,
  whatsapp: <Phone size={10} />,
  email: <Mail size={10} />,
  message: <MessageSquare size={10} />,
  requirement: <ClipboardList size={10} />,
  inquiry: <MessageSquare size={10} />,
  budget: <Coins size={10} />,
  project: <Building2 size={10} />,
  page: <Layers size={10} />,
  url: <Map size={10} />,
  file: <FileText size={10} />,
  plan: <Map size={10} />,
  brochure: <Download size={10} />,
  resume: <FileText size={10} />
};

function fieldIcon(key: string) {
  const k = key.toLowerCase();
  for (const [match, icon] of Object.entries(DATA_ICONS)) {
    if (k.includes(match)) return icon;
  }
  return <Tag size={10} />;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function formatFieldKey(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (str) => str.toUpperCase());
}

/* ─────────────────────────────────────────
   Skeleton
───────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="bg-white rounded-2xl border border-zinc-200 p-5 animate-pulse">
    <div className="flex items-center justify-between mb-3">
      <div className="h-3.5 bg-zinc-100 rounded-full w-2/5" />
      <div className="h-5 w-24 bg-zinc-100 rounded-full" />
    </div>
    <div className="h-3 bg-zinc-100 rounded-full w-1/3 mb-4" />
    <div className="rounded-xl bg-zinc-50 border border-zinc-100 p-3 space-y-3">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="flex gap-2">
          <div className="w-4 h-4 bg-zinc-100 rounded-full flex-shrink-0" />
          <div className="flex-1 space-y-1">
            <div className="h-2 bg-zinc-100 rounded-full w-1/4" />
            <div className="h-3 bg-zinc-100 rounded-full w-3/4" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

/* ─────────────────────────────────────────
   Response Card
───────────────────────────────────────── */
const ResponseCard: React.FC<{ response: FormResponse; index: number }> = ({ response: r, index }) => {
  const [delivery, setDelivery] = useState(r.crmDelivery || {});
  const [busy, setBusy] = useState<NotificationTarget | null>(null);
  const [retryError, setRetryError] = useState("");
  useEffect(() => { setDelivery(r.crmDelivery || {}); }, [r.crmDelivery]);
  const retry = async (target: NotificationTarget) => {
    if (!window.confirm(target === "email" ? "Have you checked that the notification email was not received? Resending could create a duplicate email." : "Have you verified that this lead is missing from the selected CRM? Resending an existing lead can create a duplicate.")) return;
    setBusy(target);
    setRetryError("");
    try {
      const res = await retryCrmDelivery(r.id, target);
      setDelivery(previous => ({ ...previous, [target]: res.data.state }));
    } catch (err: any) {
      setRetryError(err.response?.data?.message || "Retry could not be confirmed. Refresh and check the destination before trying again.");
    } finally { setBusy(null); }
  };
  const canRetry = (state?: CrmDeliveryState) => !state || state.status === "failed" ||
    state.status === "uncertain" || state.status === "pending" ||
    (state.status === "sending" && Date.now() - Date.parse(state.updatedAt) > 5 * 60 * 1000);

  const label = FORM_LABELS[r.formName] ?? r.formName;
  const entries = Object.entries(r.data);

  return (
    <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden hover:border-zinc-300 hover:shadow-lg transition-all duration-200 group">

      {/* Card header strip */}
      <div className="bg-gradient-to-r from-[#DD2A1B]/5 to-transparent px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-lg bg-[#DD2A1B]/10 flex items-center justify-center text-[10px] font-bold text-[#DD2A1B]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="flex items-center gap-1.5 text-zinc-400">
            <Calendar size={11} />
            <span className="text-[11px]">{formatDate(r.createdAt)}</span>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-zinc-200 text-zinc-600 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
          {label}
        </span>
      </div>

      <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-100 space-y-2">
        <p className="text-xs font-semibold text-zinc-700">Notification delivery · Lead #{r.id}</p>
        {(["website", "google", "email"] as const).map(target => {
          const state = delivery[target];
          const status = state?.status || "untracked";
          return (
            <div key={target} className="flex items-start justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-zinc-700">{target === "website" ? "Website CRM" : target === "google" ? "Google CRM" : "Email"}: <span className={status === "sent" ? "text-green-700" : status === "failed" || status === "uncertain" ? "text-red-700" : "text-zinc-500"}>{status}</span></p>
                {state && <p className="text-zinc-500">{state.attempts} attempt(s){state.code ? ` · ${state.code}` : ""}{state.httpStatus ? ` · HTTP ${state.httpStatus}` : ""}{state.durationMs !== undefined ? ` · ${state.durationMs}ms` : ""}</p>}
                {state?.detail && <p className="text-zinc-600 break-words">{state.detail}</p>}
                {!state && <p className="text-zinc-500">Delivery predates tracking; verify the destination first.</p>}
              </div>
              {canRetry(state) && <button disabled={busy !== null} onClick={() => retry(target)} className="shrink-0 rounded-lg border border-zinc-300 px-2 py-1 font-semibold text-zinc-700 hover:bg-white disabled:opacity-50">{busy === target ? "Sending…" : "Retry"}</button>}
            </div>
          );
        })}
        {retryError && <p role="alert" className="text-xs text-red-700">{retryError}</p>}
      </div>

      {/* Fields */}
      <div className="p-4">
        <div className="divide-y divide-zinc-100">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
              <span className="w-6 h-6 mt-0.5 rounded-lg bg-zinc-100 flex items-center justify-center flex-shrink-0 text-zinc-400">
                {fieldIcon(k)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest leading-none mb-0.5">{formatFieldKey(k)}</p>
                {k.toLowerCase().includes("resume") ? (
                  <a
                    href={String(v)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-blue-600 underline break-words"
                  >
                    View Resume
                  </a>
                ) : (
                  <p className="text-[13px] text-zinc-800 break-words leading-snug font-medium">
                    {String(v)}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   Main
───────────────────────────────────────── */
export default function FormResponses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType = searchParams.get("type") || "";
  const [responses, setResponses] = useState<FormResponse[]>([]);
  const [formFilter, setFormFilter] = useState(initialType);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const type = searchParams.get("type") || "";
    setFormFilter(type);
  }, [searchParams]);

  const handleFilterChange = (type: string) => {
    setFormFilter(type);
    if (type) {
      setSearchParams({ type });
    } else {
      setSearchParams({});
    }
  };

  const fetchResponses = async () => {
    try {
      setLoading(true);
      const res = await getFormResponses(formFilter);
      setResponses(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchResponses(); }, [formFilter]);

  const displayedResponses = responses.filter((r) => {
    if (!searchQuery.trim()) return true;
    const lowerQuery = searchQuery.toLowerCase();
    
    const label = FORM_LABELS[r.formName] ?? r.formName;
    if (label.toLowerCase().includes(lowerQuery)) return true;
    
    return Object.values(r.data).some((val) => 
      String(val).toLowerCase().includes(lowerQuery)
    );
  });

  const exportToExcel = async () => {
    try {
      const res = await exportFormResponsesAPI(formFilter);
      
      const blob = new Blob([res.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `form_responses_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to export Excel", err);
    }
  };

  const total = displayedResponses.length;

  return (
    <div
      style={{ fontFamily: "'DM Sans', sans-serif" }}
      className="min-h-screen bg-[#f4f4f5] mt-12 lg:mt-0"

    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        {/* ── Header ── */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
            <p className="text-[#DD2A1B] text-[11px] tracking-[0.2em] uppercase font-bold">Leads</p>
          </div>
          <div className="flex items-end justify-between gap-4">
            <h1
              style={{ fontFamily: "'Playfair Display', serif" }}
              className="text-3xl sm:text-4xl font-bold text-[#0f0f0f] tracking-tight leading-tight"
            >
              Form Responses
            </h1>
            {!loading && (
              <div className="flex items-center gap-2 pb-1">
                <div className="flex items-center gap-1.5 bg-white border border-zinc-200 rounded-xl px-3 py-1.5 shadow-sm">
                  <Layers size={13} className="text-[#DD2A1B]" />
                  <span className="text-sm font-bold text-zinc-700">{total}</span>
                  <span className="text-xs text-zinc-400">{total === 1 ? "response" : "responses"}</span>
                </div>
              </div>
            )}
          </div>
          {formFilter && (
            <p className="text-zinc-400 text-sm mt-1">
              Filtered by <span className="text-zinc-600 font-semibold">{FORM_LABELS[formFilter] ?? formFilter}</span>
            </p>
          )}
        </div>

        {/* ── Controls: Filter & Search ── */}
        <div className="flex flex-col gap-4 mb-6">
          {/* ── Search Bar & Export ── */}
          <div className="flex items-center gap-3 w-full">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Search responses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-xl text-sm outline-none focus:border-[#DD2A1B] focus:ring-1 focus:ring-[#DD2A1B] transition-all"
              />
            </div>

            <button 
              onClick={exportToExcel}
              disabled={responses.length === 0}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-800 text-white rounded-xl text-sm font-semibold hover:bg-zinc-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 shadow-sm"
            >
              <FileSpreadsheet size={16} />
              <span className="hidden sm:inline">Export Excel</span>
            </button>
          </div>

          {/* ── Filter Pills ── */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-2 flex flex-wrap gap-1.5 shadow-sm">
              <button
                onClick={() => handleFilterChange("")}
                className={`inline-flex items-center cursor-pointer px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${formFilter === ""
                  ? "bg-[#DD2A1B] text-white shadow-sm"
                  : "text-zinc-500 hover:bg-zinc-50"
                  }`}
              >
                All
              </button>
              {formTypes.map((type) => (
                <button
                  key={type}
                  onClick={() => handleFilterChange(type)}
                  className={`inline-flex items-center px-3.5 cursor-pointer py-2 rounded-xl text-xs font-semibold transition-all ${formFilter === type
                    ? "bg-zinc-900 text-white shadow-sm"
                    : "text-zinc-500 hover:bg-zinc-50"
                    }`}
                >
                  {FORM_LABELS[type] ?? type}
                </button>
              ))}
            </div>
        </div>

        {/* ── Content ── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : displayedResponses.length === 0 ? (
          <div className="bg-white border border-zinc-200 rounded-2xl flex flex-col items-center justify-center py-20 text-center px-6 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-[#DD2A1B]/5 flex items-center justify-center mb-4">
              <Inbox size={26} className="text-[#DD2A1B]/40" />
            </div>
            <p className="text-zinc-800 font-bold text-base">No responses found</p>
            <p className="text-zinc-400 text-sm mt-1">
              {searchQuery 
                ? `No results matching "${searchQuery}".` 
                : formFilter
                ? `No submissions for "${FORM_LABELS[formFilter] ?? formFilter}".`
                : "Responses will appear here once forms are submitted."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {displayedResponses.map((r, idx) => (
              <ResponseCard key={r._id} response={r} index={idx} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
