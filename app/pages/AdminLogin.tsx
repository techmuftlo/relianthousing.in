import { useState } from "react";
import { useNavigate } from "react-router";
import { Eye, EyeOff, LogIn } from "lucide-react";

const AdminLogin = () => {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("token", data.token);
      navigate("/admin");

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inp = `w-full px-4 py-2.5 bg-white border rounded-xl text-[#0f0f0f] placeholder-zinc-400 text-sm focus:outline-none focus:border-[#e63946] focus:ring-2 focus:ring-[#e63946]/10 transition-all ${error ? "border-red-400" : "border-zinc-200"}`;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}
      className="min-h-screen bg-[#f9f9f9] flex items-center justify-center px-4">

      <div className="w-full max-w-sm">

        {/* Card */}
        <div className="bg-white border border-zinc-100 rounded-2xl shadow-sm px-8 py-8">

          <h1 style={{ fontFamily: "'Playfair Display', serif" }}
            className="text-2xl font-bold text-[#0f0f0f] mb-1 tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-zinc-400 mb-7">Sign in to access the admin dashboard.</p>

          <form onSubmit={handleLogin} noValidate className="space-y-4">

            {error && (
              <div className="flex items-center gap-2 px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-[#DD2A1B] font-medium">
                <span>⚠</span>{error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-1.5">
                Admin ID
              </label>
              <input
                value={id}
                onChange={(e) => { setId(e.target.value); setError(""); }}
                placeholder="Enter your admin ID"
                autoComplete="username"
                className={inp}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-[0.15em] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className={`${inp} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !id || !password}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#DD2A1B] hover:bg-[#DD2A1B]/80 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Verifying…
                </>
              ) : (
                <><LogIn size={15} />Sign In</>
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

export default AdminLogin;