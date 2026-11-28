import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  BatteryCharging,
  Bot,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import type { Shuttle } from "../types";

export const ShuttleStatusPage: React.FC = () => {
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShuttle = async () => {
    setLoading(true);
    try {
      const res = await api.getShuttle();
      setShuttle(res);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load shuttle status."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShuttle();
  }, []);

  const batteryColor =
    (shuttle?.battery_percent ?? 0) > 50
      ? "bg-emerald-500"
      : (shuttle?.battery_percent ?? 0) > 20
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <div className="flex flex-col gap-5 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Shuttle Status
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Database-backed status, location, and battery telemetry for the
            warehouse shuttle.
          </p>
        </div>
        <button
          type="button"
          onClick={loadShuttle}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all shadow-xs w-fit cursor-pointer"
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div
          className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800"
          role="alert"
        >
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading && !shuttle ? (
        <div className="py-16 text-center text-slate-500 font-medium">
          Loading shuttle telemetry...
        </div>
      ) : shuttle ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 border-l-4 border-l-blue-600 rounded-2xl p-5 shadow-sm transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Bot size={16} className="text-blue-600" />
              <span>Shuttle Identifier</span>
            </div>
            <div
              className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900"
              data-testid="shuttle-identifier"
            >
              {shuttle.identifier}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Active rail shuttle unit
            </div>
          </div>

          <div className="bg-white border border-slate-200 border-l-4 border-l-indigo-600 rounded-2xl p-5 shadow-sm transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Activity size={16} className="text-indigo-600" />
              <span>Operational Status</span>
            </div>
            <div className="mt-3" data-testid="shuttle-status">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-bold bg-blue-50 text-blue-800 border border-blue-200">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                {shuttle.status}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Ready for A1 transfer tasks
            </div>
          </div>

          <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-2xl p-5 shadow-sm transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <BatteryCharging size={16} className="text-emerald-600" />
              <span>Battery Level</span>
            </div>
            <div
              className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900"
              data-testid="shuttle-battery"
            >
              {shuttle.battery_percent}%
            </div>
            <div
              className="mt-2.5 w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200"
              aria-hidden="true"
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${batteryColor}`}
                style={{ width: `${shuttle.battery_percent}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 border-l-4 border-l-slate-700 rounded-2xl p-5 shadow-sm transition-transform hover:-translate-y-0.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <MapPin size={16} className="text-slate-700" />
              <span>Last Known Location</span>
            </div>
            <div className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
              {shuttle.current_location}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Updated {new Date(shuttle.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
