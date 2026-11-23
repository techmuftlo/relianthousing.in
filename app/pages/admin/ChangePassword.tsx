import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";

const ChangePassword = () => {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setMsg("");
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/admin/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMsg("Password updated successfully.");
      setOldPassword("");
      setNewPassword("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inp = (hasError: boolean) =>
    `w-full px-4 py-2.5 bg-white border rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10 transition-all pr-11 ${
      hasError ? "border-red-400" : "border-zinc-200"
    }`;

  return (
    <div
      style={{ fontFamily: "'DM Sans', sans-serif" }}
      className="min-h-screen bg-[#f9f9f9] flex items-center justify-center px-4"
    >
      <div className="w-full max-w-sm">

        {/* Card */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm px-8 py-8">

          <h1
            style={{ fontFamily: "'Playfair Display', serif" }}
            className="text-2xl font-bold text-[#0f0f0f] mb-1 tracking-tight"
          >
            Change Password
          </h1>
          <p className="text-sm text-zinc-400 mb-7">
            Update your admin account password below.
          </p>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">

            {error && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DD2A1B] font-medium">
                <span>⚠</span>{error}
              </div>
            )}

            {msg && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-green-50 border border-green-200 rounded-xl text-xs text-green-700 font-medium">
                <span>✓</span>{msg}
              </div>
            )}

            {/* Old Password */}
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showOld ? "text" : "password"}
                  value={oldPassword}
                  onChange={(e) => { setOldPassword(e.target.value); setError(""); }}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  className={inp(!!error)}
                />
                <button
                  type="button"
                  onClick={() => setShowOld((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                  aria-label={showOld ? "Hide password" : "Show password"}
                >
                  {showOld ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setError(""); }}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  className={inp(false)}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                  aria-label={showNew ? "Hide password" : "Show password"}
                >
                  {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !oldPassword || !newPassword}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B]/80 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Updating…
                </>
              ) : (
                <><KeyRound size={15} />Update Password</>
              )}
            </button>

          </form>
        </div>

        <p className="text-center text-[11px] text-zinc-500 mt-5 tracking-wide">
          Restricted access · Reliant Housing CMS
        </p>
      </div>
    </div>
  );
};

export default ChangePassword;