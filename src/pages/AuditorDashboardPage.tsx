import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Download,
  Package,
  RefreshCw,
  Search,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import type { AuditorDashboardResponse } from "../types";

export const AuditorDashboardPage: React.FC = () => {
  const [data, setData] = useState<AuditorDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.getAuditorDashboard();
      setData(res);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load auditor dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const filteredPallets = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.active_pallets;
    return data.active_pallets.filter(
      (p) =>
        p.pallet_number.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.item_name.toLowerCase().includes(q) ||
        (p.location_code ?? "").toLowerCase().includes(q)
    );
  }, [data, searchQuery]);

  const exportCsv = () => {
    if (!data) return;
    const headers = [
      "Location",
      "Pallet Number",
      "Barcode",
      "Item Name",
      "Quantity",
      "Loaded By",
      "Loaded At",
    ];
    const rows = filteredPallets.map((p) => [
      p.location_code ?? "",
      p.pallet_number,
      p.barcode,
      `"${p.item_name.replace(/"/g, '""')}"`,
      String(p.quantity),
      p.loaded_by_username ?? "",
      p.loaded_at,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `warehouse-pallets-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-slate-500 font-medium">
        Loading auditor dashboard...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Auditor Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Read-only warehouse occupancy metrics, 7-day capacity history, and
            pallet audit log.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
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

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 border-l-4 border-l-rose-500 rounded-2xl p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Occupied Locations
              </div>
              <div
                className="mt-2 text-3xl font-extrabold text-rose-600"
                data-testid="kpi-occupied"
              >
                {data.summary.occupied_count} / {data.summary.total_storage}
              </div>
            </div>

            <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-2xl p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Free Locations
              </div>
              <div
                className="mt-2 text-3xl font-extrabold text-emerald-600"
                data-testid="kpi-free"
              >
                {data.summary.free_count} / {data.summary.total_storage}
              </div>
            </div>

            <div className="bg-white border border-slate-200 border-l-4 border-l-blue-600 rounded-2xl p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Occupancy Rate
              </div>
              <div className="mt-2 text-3xl font-extrabold text-slate-900">
                {data.summary.occupancy_rate_percent}%
              </div>
              <div className="mt-2.5 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${data.summary.occupancy_rate_percent}%` }}
                />
              </div>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  7-Day Occupancy &amp; Free Capacity
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Each bar shows occupied vs. free storage out of 24 bays. Days
                  -6 to -1 are seeded end-of-day snapshots; today reflects live
                  warehouse stock.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span className="w-3 h-3 rounded bg-rose-400" />
                  <span>Occupied</span>
                </span>
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span className="w-3 h-3 rounded bg-emerald-300" />
                  <span>Free</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-[28px_1fr] gap-2 items-stretch">
              <div className="flex flex-col justify-between h-[176px] mt-6 text-[11px] font-semibold text-slate-400 text-right pr-1">
                <span>24</span>
                <span>18</span>
                <span>12</span>
                <span>6</span>
                <span>0</span>
              </div>

              <div
                className="grid grid-cols-7 gap-2 sm:gap-3 items-end"
                role="img"
                aria-label="7-day occupancy chart"
              >
                {data.history_7_days.map((day) => {
                  const occPct = (day.occupied_count / day.total_capacity) * 100;
                  const freePct = (day.free_count / day.total_capacity) * 100;
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-1.5 group"
                      title={`${day.date}: ${day.occupied_count} occupied, ${day.free_count} free`}
                    >
                      <span className="text-[11px] sm:text-xs font-bold text-slate-700">
                        {day.occupied_count}/{day.total_capacity}
                      </span>
                      <div className="w-full max-w-[54px] h-[176px] rounded-xl overflow-hidden flex flex-col border border-slate-200 bg-slate-50 transition-transform duration-200 group-hover:-translate-y-1 group-hover:shadow-md">
                        <div
                          className="bg-emerald-300 transition-all duration-500"
                          style={{ height: `${freePct}%` }}
                        />
                        <div
                          className="bg-rose-400 transition-all duration-500"
                          style={{ height: `${occPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">
                        {day.date.slice(5)}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          day.source === "LIVE"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {day.source === "LIVE" ? "Live" : "Sample"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Package size={18} className="text-slate-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Active Stored Pallets ({filteredPallets.length})
                </h2>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-2 border border-slate-300 rounded-xl px-3 py-1.5 bg-white focus-within:ring-2 focus-within:ring-blue-500/25 focus-within:border-blue-500">
                  <Search size={15} className="text-slate-400" />
                  <input
                    type="search"
                    placeholder="Filter by bay, pallet #, barcode, item..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="text-sm outline-none bg-transparent w-44 sm:w-60 text-slate-800 placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download size={14} />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="max-h-[340px] overflow-auto custom-scrollbar rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Location</th>
                    <th className="px-4 py-3 whitespace-nowrap">Pallet #</th>
                    <th className="px-4 py-3 whitespace-nowrap">Barcode</th>
                    <th className="px-4 py-3 whitespace-nowrap">
                      Item / Product
                    </th>
                    <th className="px-4 py-3 whitespace-nowrap">Qty</th>
                    <th className="px-4 py-3 whitespace-nowrap">Loaded By</th>
                    <th className="px-4 py-3 whitespace-nowrap">Loaded At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPallets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No matching pallets in storage.
                      </td>
                    </tr>
                  ) : (
                    filteredPallets.map((p) => (
                      <tr
                        key={p.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap">
                          {p.location_code}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                          {p.pallet_number}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {p.barcode}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                          {p.item_name}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                          {p.quantity}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                          {p.loaded_by_username ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(p.loaded_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-3">
              Recent Warehouse Activity
            </h2>
            <div className="max-h-[320px] overflow-auto custom-scrollbar rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Event</th>
                    <th className="px-4 py-3 whitespace-nowrap">Location</th>
                    <th className="px-4 py-3 whitespace-nowrap">Pallet #</th>
                    <th className="px-4 py-3 whitespace-nowrap">Item</th>
                    <th className="px-4 py-3 whitespace-nowrap">User</th>
                    <th className="px-4 py-3 whitespace-nowrap">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recent_events.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No recent events recorded.
                      </td>
                    </tr>
                  ) : (
                    data.recent_events.map((ev) => (
                      <tr
                        key={ev.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                              ev.event_type === "LOAD"
                                ? "bg-rose-50 text-rose-800 border-rose-200"
                                : "bg-emerald-50 text-emerald-800 border-emerald-200"
                            }`}
                          >
                            {ev.event_type}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap">
                          {ev.location_code}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap">
                          {ev.pallet_number}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                          {ev.item_name}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                          {ev.performed_by_username ?? "—"}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(ev.occurred_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
