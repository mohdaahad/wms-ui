import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Grid3X3,
  LogOut,
  Menu,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../types";

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-amber-100 text-amber-900 border-amber-300",
  AUDITOR: "bg-indigo-100 text-indigo-900 border-indigo-300",
  TECHNICIAN: "bg-emerald-100 text-emerald-900 border-emerald-300",
};

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!user) return null;

  const canViewDashboard = user.role === "ADMIN" || user.role === "AUDITOR";
  const canManageUsers = user.role === "ADMIN";

  const navItems = [
    { to: "/", label: "Warehouse Map", icon: Grid3X3, show: true },
    { to: "/shuttle", label: "Shuttle Status", icon: Bot, show: true },
    {
      to: "/auditor",
      label: "Auditor Dashboard",
      icon: BarChart3,
      show: canViewDashboard,
    },
    {
      to: "/admin/users",
      label: "User Admin",
      icon: Users,
      show: canManageUsers,
    },
  ].filter((item) => item.show);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur border-b border-slate-800 text-slate-50 shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 font-bold text-sm sm:text-base tracking-tight whitespace-nowrap min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-sm shadow-blue-500/30 shrink-0">
              <Warehouse size={18} />
            </span>
            <span className="truncate">PalletFlow WMS</span>
          </div>

          <nav
            className="hidden md:flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800"
            aria-label="Main navigation"
          >
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/40"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                  }`
                }
              >
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div
              className="flex items-center gap-1.5 sm:gap-2 bg-slate-900 border border-slate-800 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm max-w-[155px] sm:max-w-none"
              data-testid="user-pill"
            >
              <span className="font-semibold text-slate-100 truncate">
                {user.username}
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                  ROLE_BADGE_STYLES[user.role]
                }`}
              >
                {user.role}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Logout</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 flex flex-col gap-1.5 animate-fade-in-up"
            aria-label="Mobile navigation"
          >
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:text-white hover:bg-slate-800"
                  }`
                }
              >
                <Icon size={17} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
};
