import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ArrowRightLeft, X } from "lucide-react";
import { api, ApiError } from "../api/client";
import type { WarehouseLocation } from "../types";

interface LoadPalletModalProps {
  isOpen: boolean;
  freeLocations: WarehouseLocation[];
  initialLocationCode?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const LoadPalletModal: React.FC<LoadPalletModalProps> = ({
  isOpen,
  freeLocations,
  initialLocationCode,
  onClose,
  onSuccess,
}) => {
  const [palletNumber, setPalletNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [locationCode, setLocationCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (
      initialLocationCode &&
      freeLocations.some((l) => l.code === initialLocationCode)
    ) {
      setLocationCode(initialLocationCode);
    } else if (freeLocations.length > 0) {
      setLocationCode(freeLocations[0].code);
    } else {
      setLocationCode("");
    }
  }, [isOpen, initialLocationCode, freeLocations]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError("Quantity must be a whole number of at least 1.");
      return;
    }
    if (!locationCode) {
      setError("Please select a free destination storage location.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.loadPallet({
        pallet_number: palletNumber.trim(),
        barcode: barcode.trim(),
        item_name: itemName.trim(),
        quantity: parsedQty,
        location_code: locationCode,
      });
      setPalletNumber("");
      setBarcode("");
      setItemName("");
      setQuantity("1");
      onSuccess(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load pallet.");
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="load-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 animate-scale-in">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <span className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
              <ArrowRightLeft size={20} />
            </span>
            <div>
              <h2
                id="load-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Load Pallet via A1
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Palletize at transfer dock A1 and shuttle to a free storage cell.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close load dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {error && (
            <div
              className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm font-medium text-rose-800"
              role="alert"
            >
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            <span>Pallet Number</span>
            <input
              type="text"
              required
              placeholder="e.g. PLT-2001"
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            <span>Barcode</span>
            <input
              type="text"
              required
              placeholder="e.g. 8901002000011"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            <span>Item / Product Name</span>
            <input
              type="text"
              required
              placeholder="e.g. Precision Gearboxes"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
              <span>Quantity</span>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
              <span>Destination Storage Location</span>
              <select
                required
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                disabled={freeLocations.length === 0}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-normal text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all disabled:bg-slate-100"
              >
                {freeLocations.length === 0 ? (
                  <option value="">No free locations</option>
                ) : (
                  freeLocations.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.code} (Free)
                    </option>
                  ))
                )}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || freeLocations.length === 0}
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 active:scale-[0.98] transition-all shadow-sm shadow-blue-600/25 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Transferring..." : "Confirm Load"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
