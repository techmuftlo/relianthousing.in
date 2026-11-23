//@ts-ignore
import { Link, useLocation, useNavigate } from "react-router";
import {
  LayoutDashboard,
  BookOpen,
  Menu,
  X,
  Calendar,
  Building2,
  ChevronRight,
  LogOut,
  Layers,
  UserCog,
  Key
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/blogs", label: "Blogs", icon: BookOpen },
  { to: "/admin/events", label: "Events", icon: Calendar },
  { to: "/admin/projects", label: "Projects", icon: Building2 },
  { to: "/admin/career", label: "Career", icon: UserCog },
  { to: "/admin/enquiry", label: "Enquiry", icon: Layers },
  { to: "/admin/change-password", label: "Password", icon: Key }
];

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("token");
    navigate("/admin/login");
  };

  return (
    <>
      {/* ── Mobile top bar ── */}
      <div
        style={{ fontFamily: "'DM Sans', sans-serif" }}
        className="lg:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 h-14 bg-white border-b border-zinc-100 shadow-sm"
      >
        <button
          onClick={() => setOpen(true)}
          className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-zinc-100 text-zinc-500 transition-colors"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-1.5">
          <span
            style={{ fontFamily: "'Playfair Display', serif" }}
            className="text-base font-bold text-[#0f0f0f] tracking-tight"
          >
            Reliant Housing
          </span>
        </div>

        <div className="w-9" />
      </div>

      {/* ── Backdrop ── */}
      <div
        className={`fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        onClick={() => setOpen(false)}
      />

      {/* ── Sidebar ── */}
      <aside
        style={{ fontFamily: "'DM Sans', sans-serif" }}
        className={`
          fixed top-0 left-0 z-50 h-full w-60 bg-white border-r border-zinc-100
          flex flex-col shadow-xl
          transform transition-transform duration-300 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0 lg:shadow-none
        `}
      >
        {/* ── Logo ── */}
        <div className="px-5 pt-7 pb-6 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#DD2A1B] flex items-center justify-center flex-shrink-0 shadow-sm">
                <span className="text-white text-sm font-black">R</span>
              </div>
              <div>
                <p
                  style={{ fontFamily: "'Playfair Display', serif" }}
                  className="text-base font-bold text-[#0f0f0f] leading-none"
                >
                  Reliant<span className="text-[#DD2A1B]">.</span>
                </p>
                <p className="text-[10px] text-zinc-400 uppercase tracking-widest mt-0.5 font-medium">
                  Admin Panel
                </p>
              </div>
            </div>

            {/* Close (mobile only) */}
            <button
              onClick={() => setOpen(false)}
              className="lg:hidden w-7 h-7 flex items-center justify-center rounded-lg hover:bg-zinc-100 text-zinc-400 transition-colors"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ── Nav ── */}
        <nav className="flex-1 flex flex-col gap-0.5 px-3 py-4 overflow-y-auto">
          <p className="text-[10px] font-bold text-zinc-300 uppercase tracking-[0.15em] px-3 mb-2">
            Navigation
          </p>

          {navItems.map(({ to, label, icon: Icon }) => {
            const isActive =
              to === "/admin"
                ? location.pathname === "/admin"
                : location.pathname.startsWith(to);

            return (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${isActive
                  ? "bg-[#DD2A1B] text-white shadow-sm"
                  : "text-zinc-500 hover:text-[#0f0f0f] hover:bg-zinc-50"
                  }`}
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${isActive ? "bg-white/20" : "bg-zinc-100 group-hover:bg-zinc-200"
                    }`}
                >
                  {/* @ts-ignore */}
                  <Icon
                    size={15}
                    className={isActive ? "text-white" : "text-zinc-500 group-hover:text-[#e63946]"}
                  />
                </span>

                <span className="flex-1">{label}</span>

                {isActive && (
                  <ChevronRight size={13} className="text-white/60 flex-shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Footer ── */}
        <div className="px-4 py-4 border-t border-zinc-100 space-y-2">

          {/* User pill */}
          <div className="flex items-center gap-3 px-2 py-2.5 rounded-xl bg-zinc-50 border border-zinc-100">
            <div className="w-8 h-8 rounded-xl bg-[#DD2A1B] flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">A</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#0f0f0f] truncate">Admin</p>
              <p className="text-[10px] text-zinc-400 truncate">relianthousing.in</p>
            </div>
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-500 hover:text-[#DD2A1B] hover:bg-red-50 border border-transparent hover:border-red-100 transition-all group"
          >
            <span className="w-8 h-8 rounded-lg bg-zinc-100 group-hover:bg-red-50 flex items-center justify-center flex-shrink-0 transition-colors">
              <LogOut size={14} className="text-zinc-400 group-hover:text-[#DD2A1B] transition-colors" />
            </span>
            <span>Logout</span>
          </button>

        </div>
      </aside>
    </>
  );
};

export default Sidebar;