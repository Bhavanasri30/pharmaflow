import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { WarehouseBin } from '../../types';
import { X, Box, Thermometer, ShieldAlert, CheckCircle, RefreshCw, AlertTriangle } from 'lucide-react';

interface BinDetailModalProps {
  bin: WarehouseBin | null;
  onClose: () => void;
}

export const BinDetailModal: React.FC<BinDetailModalProps> = ({ bin, onClose }) => {
  const { medicines, quarantineBatch, reorderMedicineStock } = useWarehouse();

  if (!bin) return null;

  const associatedMedicine = medicines.find((m) => m.id === bin.medicineId);
  const occupancyPercent = Math.round((bin.currentStock / bin.maxCapacity) * 100);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-[#151B23] border border-[#252D38] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#252D38] bg-[#11161D] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center font-mono font-bold text-cyan-400 text-base">
              {bin.binCode}
            </div>
            <div>
              <div className="text-base font-bold text-[#F5F7FA]">
                Aisle {bin.aisle} • Rack {bin.rack} • Shelf {bin.shelf}
              </div>
              <div className="text-xs text-[#8B96A7] font-mono">{bin.zone}</div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8B96A7] hover:text-white hover:bg-[#252D38] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Stored item summary */}
          <div className="p-4 rounded-xl bg-[#11161D] border border-[#252D38] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase text-[#8B96A7]">Assigned SKU</span>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  bin.status === 'healthy'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : bin.status === 'warning'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}
              >
                STATUS: {bin.status.toUpperCase()}
              </span>
            </div>

            <div className="text-base font-bold text-[#F5F7FA]">
              {bin.medicineName || 'Open Staging Bin'}
            </div>

            {associatedMedicine && (
              <div className="text-xs text-[#8B96A7]">
                {associatedMedicine.genericName} • {associatedMedicine.dosageForm}
              </div>
            )}
          </div>

          {/* Stock Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#11161D] border border-[#252D38] text-center">
              <span className="text-[10px] text-[#8B96A7] block uppercase">Current Stock</span>
              <span className="text-lg font-bold font-mono text-[#F5F7FA]">{bin.currentStock}</span>
            </div>

            <div className="p-3 rounded-lg bg-[#11161D] border border-[#252D38] text-center">
              <span className="text-[10px] text-[#8B96A7] block uppercase">Max Capacity</span>
              <span className="text-lg font-bold font-mono text-[#8B96A7]">{bin.maxCapacity}</span>
            </div>

            <div className="p-3 rounded-lg bg-[#11161D] border border-[#252D38] text-center">
              <span className="text-[10px] text-[#8B96A7] block uppercase">Occupancy</span>
              <span className="text-lg font-bold font-mono text-cyan-400">{occupancyPercent}%</span>
            </div>
          </div>

          {/* Occupancy bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[#8B96A7]">
              <span>Bin Utilization</span>
              <span>{bin.currentStock} / {bin.maxCapacity} Units</span>
            </div>
            <div className="w-full bg-[#0B0F14] h-2 rounded-full overflow-hidden border border-[#252D38]">
              <div
                className={`h-full rounded-full transition-all ${
                  occupancyPercent > 80 ? 'bg-emerald-500' : occupancyPercent > 30 ? 'bg-cyan-500' : 'bg-amber-500'
                }`}
                style={{ width: `${occupancyPercent}%` }}
              ></div>
            </div>
          </div>

          {/* Associated Batches */}
          {associatedMedicine && (
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8B96A7]">
                Batches in this Bin
              </span>
              <div className="space-y-2">
                {associatedMedicine.batches.map((batch) => (
                  <div
                    key={batch.id}
                    className="p-3 rounded-lg bg-[#11161D] border border-[#252D38] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-white">Batch {batch.batchNumber}</div>
                      <div className="text-[11px] text-[#8B96A7]">
                        Expires in <strong className="text-cyan-300">{batch.daysUntilExpiry} days</strong> ({batch.expiryDate})
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono font-bold text-[#F5F7FA]">
                        {batch.availableQty} {associatedMedicine.unit}
                      </div>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded border ${
                          batch.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : batch.status === 'expiring_soon'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}
                      >
                        {batch.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="pt-3 border-t border-[#252D38] flex gap-2">
            {associatedMedicine && (
              <button
                onClick={() => {
                  reorderMedicineStock(associatedMedicine.id, 100);
                  onClose();
                }}
                className="flex-1 py-2.5 px-3 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-semibold text-xs flex items-center justify-center space-x-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Trigger Restock (+100)</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="py-2.5 px-4 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-[#252D38] text-xs font-medium text-[#8B96A7] hover:text-white transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
