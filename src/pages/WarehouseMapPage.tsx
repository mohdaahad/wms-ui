import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Bot,
  CheckCircle2,
  Package,
  PackageOpen,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import { LoadPalletModal } from "../components/LoadPalletModal";
import { useAuth } from "../context/AuthContext";
import type { WarehouseLocation, WarehouseMapResponse } from "../types";

const POLL_INTERVAL_MS = 3000;
const COLUMNS = ["A", "B", "C", "D", "E"] as const;
const ROWS = [1, 2, 3, 4, 5] as const;

type FilterMode = "ALL" | "FREE" | "OCCUPIED";

export const WarehouseMapPage: React.FC = () => {
  const { user } = useAuth();
  const canOperate = user?.role === "TECHNICIAN" || user?.role === "ADMIN";

  const [data, setData] = useState<WarehouseMapResponse | null>(null);
  const [selectedCode, setSelectedCode] = useState<string>("A1");
  const [loading, setLoading] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [filterMode, setFilterMode] = useState<FilterMode>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [loadInitialCode, setLoadInitialCode] = useState<string | undefined>(
    undefined
  );
  const [confirmUnloadCode, setConfirmUnloadCode] = useState<string | null>(
    null
  );
  const [unloading, setUnloading] = useState(false);

  const fetchMap = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await api.getWarehouseMap();
      setData(res);
      setLastSyncedAt(new Date());
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load warehouse map."
      );
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMap(true);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMap(false);
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [fetchMap]);

  const locationByCode = useMemo(() => {
    const map = new Map<string, WarehouseLocation>();
    for (const loc of data?.locations ?? []) {
      map.set(loc.code, loc);
    }
    return map;
  }, [data]);

  const selectedLocation = locationByCode.get(selectedCode);

  const freeLocations = useMemo(() => {
    return (data?.locations ?? []).filter((l) => l.status === "FREE");
  }, [data]);

  const matchesFilter = (loc: WarehouseLocation): boolean => {
    if (filterMode === "FREE" && loc.status !== "FREE") return false;
    if (filterMode === "OCCUPIED" && loc.status !== "OCCUPIED") return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    if (loc.code.toLowerCase().includes(q)) return true;
    if (!loc.pallet) return false;
    return (
      loc.pallet.pallet_number.toLowerCase().includes(q) ||
      loc.pallet.barcode.toLowerCase().includes(q) ||
      loc.pallet.item_name.toLowerCase().includes(q)
    );
  };

  const openLoadModal = (preferredCode?: string) => {
    setLoadInitialCode(preferredCode);
    setLoadModalOpen(true);
  };

  const handleLoadSuccess = async (message: string) => {
    setLoadModalOpen(false);
    setConfirmUnloadCode(null);
    setFeedback({ type: "success", text: message });
    await fetchMap(false);
  };

  const handleUnload = async (locationCode: string) => {
    setUnloading(true);
    setFeedback(null);
    try {
      const res = await api.unloadPallet(locationCode);
      setConfirmUnloadCode(null);
      setFeedback({ type: "success", text: res.message });
      await fetchMap(false);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof ApiError ? err.message : "Failed to unload pallet.",
      });
    } finally {
      setUnloading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-slate-500 font-medium">
        Loading warehouse floor...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Warehouse Floor Map (5×5)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            A1 is the transient transfer dock. The 24 storage bays hold one
            pallet each.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => fetchMap(false)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all shadow-xs cursor-pointer"
          >
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          {canOperate && (
            <button
              type="button"
              onClick={() => openLoadModal()}
              disabled={freeLocations.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm shadow-blue-600/25 disabled:opacity-50 cursor-pointer"
            >
              <Plus size={16} />
              <span>Load</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          className="flex items-center justify-between gap-3 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-800 animate-fade-in-up"
          role="alert"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={17} />
            {error}
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium animate-fade-in-up ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
          role="status"
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 size={17} />
            ) : (
              <AlertCircle size={17} />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {data && (
        <>
          <div
            className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3"
            aria-label="Map legend and capacity summary"
          >
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700">
                <span className="w-3.5 h-3.5 rounded bg-blue-100 border-2 border-dashed border-blue-500" />
                <span>A1 Transfer Point</span>
              </span>
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700">
                <span className="w-3.5 h-3.5 rounded bg-emerald-100 border-2 border-emerald-500" />
                <span>Free ({data.summary.free_count}/24)</span>
              </span>
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700">
                <span className="w-3.5 h-3.5 rounded bg-rose-100 border-2 border-rose-500" />
                <span>Occupied ({data.summary.occupied_count}/24)</span>
              </span>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                title={
                  lastSyncedAt
                    ? `Last synced at ${lastSyncedAt.toLocaleTimeString()}`
                    : "Syncing"
                }
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live · 3s sync</span>
              </span>

              {data.shuttle && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                  <Bot size={13} className="text-blue-600" />
                  <strong>{data.shuttle.identifier}</strong>
                  <span>·</span>
                  <span>{data.shuttle.status}</span>
                  <span>·</span>
                  <span>{data.shuttle.battery_percent}%</span>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">
            <section
              className="min-w-0 bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 shadow-sm"
              aria-label="5 by 5 warehouse grid"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  {(["ALL", "FREE", "OCCUPIED"] as FilterMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setFilterMode(mode)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        filterMode === mode
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {mode === "ALL"
                        ? "All (25)"
                        : mode === "FREE"
                        ? `Free (${data.summary.free_count})`
                        : `Occupied (${data.summary.occupied_count})`}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 border border-slate-300 rounded-xl px-3 py-1.5 bg-white focus-within:ring-2 focus-within:ring-blue-500/25 focus-within:border-blue-500 transition-all">
                  <Search size={14} className="text-slate-400" />
                  <input
                    type="search"
                    placeholder="Highlight pallet, item, bay..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="text-xs sm:text-sm outline-none bg-transparent w-40 sm:w-48 text-slate-800 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="overflow-x-auto custom-scrollbar pb-1">
                <div className="min-w-[330px] flex flex-col gap-2">
                  {/* Column axis headers A-E */}
                  <div className="grid grid-cols-[22px_repeat(5,minmax(0,1fr))] sm:grid-cols-[28px_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2.5 text-center">
                    <div />
                    {COLUMNS.map((col) => (
                      <div
                        key={col}
                        className="text-[11px] font-bold uppercase tracking-wider text-slate-400"
                      >
                        {col}
                      </div>
                    ))}
                  </div>

                  {/* Rows 1-5 */}
                  {ROWS.map((row) => (
                    <div
                      key={row}
                      className="grid grid-cols-[22px_repeat(5,minmax(0,1fr))] sm:grid-cols-[28px_repeat(5,minmax(0,1fr))] gap-1.5 sm:gap-2.5 items-stretch"
                    >
                      <div className="flex items-center justify-center text-[11px] font-bold text-slate-400">
                        {row}
                      </div>
                      {COLUMNS.map((col) => {
                        const code = `${col}${row}`;
                        const loc = locationByCode.get(code);
                        if (!loc) return <div key={code} />;

                        const isSelected = loc.code === selectedCode;
                        const isDimmed = !matchesFilter(loc);
                        const hasShuttle =
                          data.shuttle?.current_location === loc.code;

                        const cellTheme =
                          loc.status === "TRANSFER_POINT"
                            ? "bg-gradient-to-br from-blue-50 to-blue-100/80 border-blue-500 border-dashed text-blue-950"
                            : loc.status === "OCCUPIED"
                            ? "bg-rose-50 border-rose-500 text-rose-950"
                            : "bg-emerald-50 border-emerald-500 text-emerald-950";

                        return (
                          <button
                            key={loc.code}
                            type="button"
                            data-testid={`cell-${loc.code}`}
                            data-status={loc.status}
                            onClick={() => {
                              setSelectedCode(loc.code);
                              setConfirmUnloadCode(null);
                            }}
                            className={`relative rounded-xl border-2 p-2 sm:p-2.5 text-left flex flex-col justify-between gap-1 min-h-[78px] sm:min-h-[96px] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] cursor-pointer ${cellTheme} ${
                              isSelected
                                ? "ring-3 ring-slate-900 ring-offset-2 shadow-md"
                                : ""
                            } ${isDimmed ? "opacity-30" : "opacity-100"}`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="font-extrabold text-xs sm:text-sm tracking-tight">
                                {loc.code}
                              </span>
                              {loc.status === "TRANSFER_POINT" ? (
                                <ArrowRightLeft
                                  size={14}
                                  className="shrink-0"
                                  aria-hidden="true"
                                />
                              ) : loc.status === "OCCUPIED" ? (
                                <Package
                                  size={14}
                                  className="shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <CheckCircle2
                                  size={14}
                                  className="shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </div>

                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">
                                {loc.status === "TRANSFER_POINT"
                                  ? "TRANSFER"
                                  : loc.status === "OCCUPIED"
                                  ? "OCCUPIED"
                                  : "FREE"}
                              </span>

                              {loc.pallet && (
                                <>
                                  <span
                                    className="text-[11px] font-bold truncate"
                                    title={loc.pallet.pallet_number}
                                  >
                                    {loc.pallet.pallet_number}
                                  </span>
                                  <span
                                    className="hidden sm:block text-[10px] opacity-80 truncate"
                                    title={loc.pallet.item_name}
                                  >
                                    {loc.pallet.item_name}
                                  </span>
                                </>
                              )}

                              {hasShuttle && (
                                <span
                                  className="mt-0.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold w-fit"
                                  title="Shuttle current location"
                                >
                                  <Bot size={10} />
                                  <span className="hidden sm:inline">
                                    {data.shuttle?.identifier}
                                  </span>
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <aside
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm lg:sticky lg:top-20"
              aria-label="Location details"
            >
              {selectedLocation ? (
                <div key={selectedLocation.code} className="animate-fade-in-up">
                  <div className="flex items-center justify-between gap-2 pb-3.5 mb-4 border-b border-slate-100">
                    <h2 className="text-lg font-bold text-slate-900">
                      Location {selectedLocation.code}
                    </h2>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                        selectedLocation.status === "TRANSFER_POINT"
                          ? "bg-blue-50 text-blue-800 border-blue-200"
                          : selectedLocation.status === "OCCUPIED"
                          ? "bg-rose-50 text-rose-800 border-rose-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {selectedLocation.status === "TRANSFER_POINT"
                        ? "Transfer Point"
                        : selectedLocation.status === "OCCUPIED"
                        ? "Occupied"
                        : "Free"}
                    </span>
                  </div>

                  {selectedLocation.status === "TRANSFER_POINT" && (
                    <div className="flex flex-col gap-4">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        <strong>A1</strong> is the transient entry/exit dock
                        where the shuttle picks up newly palletized loads and
                        returns unloaded pallets out of warehouse stock.
                      </p>
                      {canOperate && (
                        <button
                          type="button"
                          onClick={() => openLoadModal()}
                          disabled={freeLocations.length === 0}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm shadow-blue-600/25 disabled:opacity-50 cursor-pointer"
                        >
                          <Plus size={16} />
                          <span>Load New Pallet</span>
                        </button>
                      )}
                    </div>
                  )}

                  {selectedLocation.status === "FREE" && (
                    <div className="flex flex-col gap-4">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Storage bay <strong>{selectedLocation.code}</strong> is
                        empty and ready to receive a pallet transferred from A1.
                      </p>
                      {canOperate && (
                        <button
                          type="button"
                          onClick={() => openLoadModal(selectedLocation.code)}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm shadow-blue-600/25 cursor-pointer"
                        >
                          <Plus size={16} />
                          <span>Load to {selectedLocation.code}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {selectedLocation.status === "OCCUPIED" &&
                    selectedLocation.pallet && (
                      <div className="flex flex-col gap-4">
                        <dl className="grid gap-2.5 text-sm">
                          <div className="flex justify-between gap-3 pb-2 border-b border-slate-100">
                            <dt className="text-slate-500">Pallet Number</dt>
                            <dd
                              className="font-bold text-slate-900 text-right"
                              data-testid="detail-pallet-number"
                            >
                              {selectedLocation.pallet.pallet_number}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3 pb-2 border-b border-slate-100">
                            <dt className="text-slate-500">Barcode</dt>
                            <dd
                              className="font-mono font-semibold text-slate-800 text-right"
                              data-testid="detail-barcode"
                            >
                              {selectedLocation.pallet.barcode}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3 pb-2 border-b border-slate-100">
                            <dt className="text-slate-500">Item / Product</dt>
                            <dd
                              className="font-semibold text-slate-900 text-right"
                              data-testid="detail-item-name"
                            >
                              {selectedLocation.pallet.item_name}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3 pb-2 border-b border-slate-100">
                            <dt className="text-slate-500">Quantity</dt>
                            <dd
                              className="font-bold text-slate-900 text-right"
                              data-testid="detail-quantity"
                            >
                              {selectedLocation.pallet.quantity}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3 pb-2 border-b border-slate-100">
                            <dt className="text-slate-500">Loaded By</dt>
                            <dd className="font-medium text-slate-700 text-right">
                              {selectedLocation.pallet.loaded_by_username ?? "—"}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3 pb-1">
                            <dt className="text-slate-500">Loaded At</dt>
                            <dd className="font-medium text-slate-700 text-right text-xs">
                              {new Date(
                                selectedLocation.pallet.loaded_at
                              ).toLocaleString()}
                            </dd>
                          </div>
                        </dl>

                        {canOperate && (
                          <>
                            {confirmUnloadCode === selectedLocation.code ? (
                              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex flex-col gap-2.5 animate-scale-in">
                                <p className="text-xs font-semibold text-rose-900">
                                  Return {selectedLocation.pallet.pallet_number}{" "}
                                  from {selectedLocation.code} to A1 and remove
                                  from stock?
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmUnloadCode(null)}
                                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUnload(selectedLocation.code)
                                    }
                                    disabled={unloading}
                                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                                  >
                                    {unloading
                                      ? "Unloading..."
                                      : "Confirm Unload"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmUnloadCode(selectedLocation.code)
                                }
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-sm font-semibold text-white hover:bg-rose-700 active:scale-[0.98] transition-all shadow-sm shadow-rose-600/20 cursor-pointer"
                              >
                                <PackageOpen size={16} />
                                <span>Unload {selectedLocation.code}</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Select a location on the grid.
                </p>
              )}
            </aside>
          </div>
        </>
      )}

      <LoadPalletModal
        isOpen={loadModalOpen}
        freeLocations={freeLocations}
        initialLocationCode={loadInitialCode}
        onClose={() => setLoadModalOpen(false)}
        onSuccess={handleLoadSuccess}
      />
    </div>
  );
};
