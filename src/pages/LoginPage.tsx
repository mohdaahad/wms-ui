import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Warehouse } from "lucide-react";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to sign in. Check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-slate-950 bg-[radial-gradient(circle_at_20%_20%,rgba(37,99,235,0.2),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(16,185,129,0.14),transparent_45%)]">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-7 sm:p-8 animate-scale-in">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-600/30 mb-3">
            <Warehouse size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            PalletFlow WMS
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Sign in to access the 5×5 warehouse floor, shuttle telemetry, and
            role-based operations.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div
              className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm font-medium text-rose-800 animate-fade-in-up"
              role="alert"
            >
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            <span>Username</span>
            <input
              type="text"
              name="username"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all"
            />
          </label>

          <div className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            <label htmlFor="login-password">Password</label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 w-full py-2.5 px-4 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.99] transition-all shadow-md shadow-blue-600/25 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2 py-2">
            <strong className="block text-xs font-bold text-slate-800">
              Admin
            </strong>
            <span className="text-[11px] text-slate-500">Full + Users</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2 py-2">
            <strong className="block text-xs font-bold text-slate-800">
              Auditor
            </strong>
            <span className="text-[11px] text-slate-500">Read + Stats</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-2 py-2">
            <strong className="block text-xs font-bold text-slate-800">
              Technician
            </strong>
            <span className="text-[11px] text-slate-500">Load / Unload</span>
          </div>
        </div>
      </div>
    </div>
  );
};
