import { useEffect, useState } from "react";
import { getBlogs, getEvents, getProjects, getFormResponses } from "../../api/api";
import type { FormResponse } from "../../api/api";
import { Link } from "react-router";
import {
  Calendar, Layers,
  PenLine, CalendarPlus, ArrowRight,
  Building2, Plus, MessageSquare, Phone,
  Mail, Clock, Sparkles, User,
  ClipboardList
} from "lucide-react";

/* ─────────────────────────────────────────
   Stat Card
 ───────────────────────────────────────── */
const StatCard = ({
  icon: Icon, label, value, sub, accent,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  sub?: string;
  accent?: boolean;
}) => (
  <div className={`relative rounded-2xl border p-5 flex flex-col gap-4 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
    accent ? "bg-[#DD2A1B] border-[#DD2A1B] shadow-sm" : "bg-white border-zinc-100 shadow-sm"
  }`}>
    <div className={`absolute -top-4 -right-4 w-24 h-24 rounded-full opacity-10 ${accent ? "bg-white" : "bg-[#DD2A1B]"}`} />
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${accent ? "bg-white/20" : "bg-red-50 border border-red-100"}`}>
      <Icon size={18} className={accent ? "text-white" : "text-[#DD2A1B]"} />
    </div>
    <div>
      <p className={`text-3xl font-bold tracking-tight ${accent ? "text-white" : "text-[#0f0f0f]"}`}>{value}</p>
      <p className={`text-sm font-medium mt-0.5 ${accent ? "text-white/80" : "text-zinc-500"}`}>{label}</p>
      {sub && <p className={`text-xs mt-1 ${accent ? "text-white/60" : "text-zinc-400"}`}>{sub}</p>}
    </div>
  </div>
);

const StatSkeleton = () => (
  <div className="h-36 rounded-2xl bg-zinc-100 border border-zinc-100 animate-pulse shadow-sm" />
);

/* ─────────────────────────────────────────
   Quick Action
 ───────────────────────────────────────── */
const QuickAction: React.FC<{
  to: string; icon: React.ElementType; label: string; description: string;
}> = ({ to, icon: Icon, label, description }) => (
  <Link to={to}
    className="flex items-center gap-4 p-4 bg-white border border-zinc-100 rounded-2xl hover:border-zinc-200 hover:shadow-md transition-all group shadow-sm">
    <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center flex-shrink-0 group-hover:bg-[#DD2A1B] group-hover:border-[#DD2A1B] transition-colors">
      <Icon size={16} className="text-[#DD2A1B] group-hover:text-white transition-colors" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-semibold text-[#0f0f0f]">{label}</p>
      <p className="text-xs text-zinc-400 mt-0.5">{description}</p>
    </div>
    <ArrowRight size={15} className="text-zinc-300 group-hover:text-[#DD2A1B] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
  </Link>
);

const FORM_NAME_LABELS: Record<string, string> = {
  leadGenModal: "Lead Gen Modal",
  leadGenPopup: "Lead Gen Popup",
  contactSiteVisit: "Site Visit",
  floorPlanUnlock: "Floor Plan",
  brochureDownload: "Brochure",
  footerEnquiry: "Footer Enquiry",
  "customer-inquiry": "Customer Inquiry",
  "vendor-registration": "Vendor Registration",
  "channel-partner-registration": "Channel Partner",
  jobApplication: "Job Application",
};

function formatLeadDate(isoString: string) {
  if (!isoString) return "";
  const d = new Date(isoString);
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/* ─────────────────────────────────────────
   Main
 ───────────────────────────────────────── */
const Dashboard = () => {
  const [totalBlogs, setTotalBlogs]   = useState(0);
  const [published, setPublished]     = useState(0);
  const [drafts, setDrafts]           = useState(0);
  const [events, setEvents]           = useState(0);
  const [projects, setProjects]       = useState(0);
  const [projectsByStatus, setProjectsByStatus] = useState({ ready: 0, underConstruction: 0, soldOut: 0 });
  
  const [totalLeads, setTotalLeads]   = useState(0);
  const [modalLeads, setModalLeads]   = useState(0);
  const [recentLeads, setRecentLeads] = useState<FormResponse[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [blogRes, eventRes, projectRes, formRes] = await Promise.all([
          getBlogs({ limit: 100 }),
          getEvents(),
          getProjects(),
          getFormResponses(),
        ]);
        const blogs = blogRes.data.data;
        const projectsData = projectRes.data.data;
        const formResponses: FormResponse[] = formRes.data.data || [];

        setTotalBlogs(blogs.length);
        setPublished(blogs.filter((b: any) => b.status === "published").length);
        setDrafts(blogs.filter((b: any) => b.status === "draft").length);
        setEvents(eventRes.data.data.length);
        setProjects(projectsData.length);
        setProjectsByStatus({
          ready:             projectsData.filter((p: any) => p.status === "Ready").length,
          underConstruction: projectsData.filter((p: any) => p.status === "Under Construction").length,
          soldOut:           projectsData.filter((p: any) => p.status === "Sold Out").length,
        });

        setTotalLeads(formResponses.length);
        const modalCount = formResponses.filter(
          (f) => f.formName === "leadGenModal" || f.formName === "leadGenPopup"
        ).length;
        setModalLeads(modalCount);
        setRecentLeads(formResponses.slice(0, 6));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  const totalContent = totalBlogs + events + projects;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }} className="min-h-screen bg-[#f4f4f5] mt-12 lg:mt-0">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        {/* ── Header ── */}
        <div className="mb-7">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DD2A1B]" />
            <p className="text-[#DD2A1B] text-[11px] tracking-[0.2em] uppercase font-bold">Overview</p>
          </div>
          <h1 style={{ fontFamily: "'Playfair Display', serif" }} className="text-3xl font-bold text-[#0f0f0f] tracking-tight">
            Dashboard
          </h1>
          <p className="text-zinc-400 text-sm mt-1">{today}</p>
        </div>

        {/* ── Welcome Banner ── */}
        <div className="relative bg-[#0f0f0f] rounded-2xl p-6 sm:p-8 mb-6 overflow-hidden shadow-md">
          <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-[#e63946]/20 blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/2 w-32 h-32 rounded-full bg-[#e63946]/10 blur-2xl pointer-events-none" />
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-12 h-12 rounded-2xl bg-[#e63946]/15 border border-[#e63946]/20 flex items-center justify-center flex-shrink-0">
              <Sparkles size={22} className="text-[#DD2A1B]" />
            </div>
            <div className="flex-1">
              <h2 className="text-white font-bold text-lg leading-tight">Welcome back, Admin</h2>
              <p className="text-zinc-400 text-sm mt-1 max-w-md leading-relaxed">
                Track real-time leads from the Lead Generation Modal and manage blogs, events, and project listings.
              </p>
            </div>
            <Link to="/admin/enquiry?type=leadGenModal"
              className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5 bg-[#DD2A1B] hover:bg-[#b81e11] text-white text-sm font-semibold rounded-xl transition-all shadow-sm">
              <MessageSquare size={14} />
              View Modal Leads ({modalLeads})
            </Link>
          </div>
        </div>

        {/* ── Stats grid ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {loading ? (
            [...Array(4)].map((_, i) => <StatSkeleton key={i} />)
          ) : (
            <>
              {/* Accent — spans 2 cols on mobile, 1 on lg */}
              <div className="col-span-2 lg:col-span-1">
                <StatCard icon={MessageSquare} label="Total Leads" value={totalLeads} sub={`${modalLeads} from lead modal`} accent />
              </div>
              <StatCard icon={Layers}      label="Total Content" value={totalContent} sub={`${totalBlogs} blogs · ${projects} projects`} />
              <StatCard icon={Calendar}    label="Events"        value={events}       sub="total events" />
              <StatCard icon={Building2}   label="Projects"      value={projects}     sub={`${projectsByStatus.ready} ready to move`} />
            </>
          )}
        </div>

        {/* ── Recent Lead Gen Submissions Section ── */}
        <div className="bg-white border border-zinc-100 rounded-2xl p-5 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#DD2A1B] animate-pulse" />
              <p className="text-sm font-semibold text-zinc-800">Recent Leads & Modal Inquiries</p>
            </div>
            <Link
              to="/admin/enquiry"
              className="text-xs text-[#DD2A1B] font-semibold hover:underline flex items-center gap-1"
            >
              View all enquiries ({totalLeads}) →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-zinc-50 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : recentLeads.length === 0 ? (
            <div className="py-8 text-center text-zinc-400 text-sm">
              No inquiries received yet. Submissions from the website will appear here in real time.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {recentLeads.map((item) => {
                const isModal = item.formName === "leadGenModal" || item.formName === "leadGenPopup";
                const d = item.data || {};
                const name = d.name || `${d.firstName || ""} ${d.lastName || ""}`.trim() || "Visitor";
                const phone = d.phone || d.mobile || "";
                const email = d.email || "";
                const message = d.message || d.requirement || d.inquiry || "";
                const label = FORM_NAME_LABELS[item.formName] ?? item.formName;

                return (
                  <div key={item._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        isModal ? "bg-red-50 text-[#DD2A1B] border border-red-100" : "bg-zinc-100 text-zinc-600"
                      }`}>
                        <User size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-zinc-900">{name}</p>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            isModal
                              ? "bg-[#DD2A1B]/10 text-[#DD2A1B] border border-[#DD2A1B]/20"
                              : "bg-zinc-100 text-zinc-600"
                          }`}>
                            {label}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1 flex-wrap">
                          {phone && (
                            <a href={`tel:${phone}`} className="flex items-center gap-1 hover:text-[#DD2A1B]">
                              <Phone size={11} />
                              {phone}
                            </a>
                          )}
                          {email && (
                            <a href={`mailto:${email}`} className="flex items-center gap-1 hover:text-[#DD2A1B]">
                              <Mail size={11} />
                              {email}
                            </a>
                          )}
                        </div>
                        {message && (
                          <p className="text-xs text-zinc-600 mt-1 line-clamp-1 italic bg-zinc-50 px-2 py-1 rounded-md border border-zinc-100">
                            "{message}"
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center sm:flex-col sm:items-end justify-between text-xs text-zinc-400 flex-shrink-0">
                      <span className="flex items-center gap-1">
                        <Clock size={11} />
                        {formatLeadDate(item.createdAt)}
                      </span>
                      {d.page && (
                        <span className="text-[10px] text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded mt-1">
                          {String(d.page)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Blog publish rate ── */}
        {!loading && totalBlogs > 0 && (
          <div className="bg-white border border-zinc-100 rounded-2xl p-5 mb-3 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-zinc-700">Blog publish rate</p>
              <p className="text-xs text-zinc-400 font-medium">{published} of {totalBlogs} published</p>
            </div>
            <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
              <div className="h-full bg-[#DD2A1B] rounded-full transition-all duration-700"
                style={{ width: `${totalBlogs > 0 ? Math.round((published / totalBlogs) * 100) : 0}%` }} />
            </div>
            <div className="flex items-center gap-4 mt-3">
              <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#DD2A1B]" /><span className="text-xs text-zinc-400">{published} Published</span></div>
              <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-zinc-200" /><span className="text-xs text-zinc-400">{drafts} Draft{drafts !== 1 ? "s" : ""}</span></div>
            </div>
          </div>
        )}

        {/* ── Project status breakdown ── */}
        {!loading && projects > 0 && (
          <div className="bg-white border border-zinc-100 rounded-2xl p-5 mb-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-zinc-700">Project status</p>
              <Link to="/admin/projects" className="text-xs text-[#DD2A1B] font-semibold hover:text-[#DD2A1B] transition-colors">
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-amber-50 border border-amber-100 rounded-xl">
                <p className="text-xl font-bold text-amber-600">{projectsByStatus.underConstruction}</p>
                <p className="text-[11px] text-amber-500 font-medium mt-0.5">Under Construction</p>
              </div>
              <div className="text-center p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                <p className="text-xl font-bold text-emerald-600">{projectsByStatus.ready}</p>
                <p className="text-[11px] text-emerald-500 font-medium mt-0.5">Ready to Move</p>
              </div>
              <div className="text-center p-3 bg-zinc-50 border border-zinc-200 rounded-xl">
                <p className="text-xl font-bold text-zinc-500">{projectsByStatus.soldOut}</p>
                <p className="text-[11px] text-zinc-400 font-medium mt-0.5">Sold Out</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Quick Actions ── */}
        <div>
          <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.15em] mb-3">Quick actions</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <QuickAction to="/admin/enquiry?type=leadGenModal" icon={MessageSquare} label="Lead Gen Modal Responses" description="Review leads captured from popups" />
            <QuickAction to="/admin/enquiry"                  icon={ClipboardList} label="All Form Enquiries"        description="View site visits, brochures & export Excel" />
            <QuickAction to="/admin/create"                   icon={PenLine}       label="Write a new blog post"     description="Start drafting and publish content" />
            <QuickAction to="/admin/projects/create"          icon={Plus}          label="Add a new project"          description="List a new residential project" />
            <QuickAction to="/admin/events/create"            icon={CalendarPlus}  label="Create a new event"         description="Add an upcoming event with images" />
            <QuickAction to="/admin/projects"                 icon={Building2}     label="Manage all projects"        description="Edit listings, status and media" />
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;