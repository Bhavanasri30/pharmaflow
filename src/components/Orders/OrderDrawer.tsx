import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { Order } from '../../types';
import {
  X,
  Brain,
  CheckCircle,
  AlertTriangle,
  Clock,
  MapPin,
  Building2,
  Phone,
  ShieldCheck,
  Zap,
  ArrowRight,
  Split,
  RefreshCw
} from 'lucide-react';

interface OrderDrawerProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderDrawer: React.FC<OrderDrawerProps> = ({ order, onClose }) => {
  const { acceptOrderAllocation, overrideOrderAllocation, reorderMedicineStock, medicines } = useWarehouse();
  const [showOverride, setShowOverride] = useState(false);
  const [selectedCustomBatch, setSelectedCustomBatch] = useState<string>('');
  const [overrideNotes, setOverrideNotes] = useState<string>('');

  if (!order) return null;

  const orderMedicine = medicines.find((m) => m.id === order.items[0]?.medicineId);
  const availableBatches = orderMedicine?.batches.filter((b) => b.status !== 'quarantined') || [];
  
  const totalRequired = order.items.reduce((acc, item) => acc + item.requestedQty, 0);
  const totalAllocated = order.items.reduce((acc, item) => acc + item.allocatedQty, 0);
  const hasShortage = totalAllocated < totalRequired;
  const shortageQty = totalRequired - totalAllocated;

  const handleAccept = () => {
    acceptOrderAllocation(order.id);
  };

  const handleOverrideSubmit = () => {
    if (!selectedCustomBatch) return;
    overrideOrderAllocation(order.id, selectedCustomBatch, overrideNotes);
    setShowOverride(false);
  };

  const handleCreateReplenishment = () => {
    if (orderMedicine) {
      reorderMedicineStock(orderMedicine.id, Math.max(100, shortageQty * 2));
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-[#151B23] border-l border-[#252D38] h-full flex flex-col shadow-2xl overflow-y-auto">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-[#252D38] bg-[#11161D] flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center space-x-3">
            <div
              className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider ${
                order.priority === 'critical'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : order.priority === 'high'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              }`}
            >
              {order.priority} PRIORITY • SCORE {order.priorityScore}
            </div>
            <span className="font-mono text-sm font-bold text-[#F5F7FA]">{order.orderNumber}</span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8B96A7] hover:text-white hover:bg-[#252D38] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="p-4 sm:p-6 space-y-5 flex-1">
          {/* Customer & Facility info */}
          <div className="p-4 rounded-xl bg-[#11161D] border border-[#252D38] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 font-mono">DESTINATION FACILITY</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {order.customer.tier.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div className="text-base font-bold text-[#F5F7FA] flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-[#8B96A7]" />
              <span>{order.customer.name}</span>
            </div>
            <div className="text-xs text-[#8B96A7] flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#8B96A7]" />
              <span>{order.customer.address}</span>
            </div>
            <div className="text-xs text-[#8B96A7] flex items-center space-x-1.5">
              <Phone className="w-3.5 h-3.5 text-[#8B96A7]" />
              <span>{order.customer.contactPhone}</span>
            </div>
          </div>

          {/* SLA & Time Window */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-[#11161D] border border-[#252D38]">
              <span className="text-[11px] text-[#8B96A7] block mb-1">SLA Target Window</span>
              <div className="flex items-baseline space-x-1.5">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="text-xl font-bold font-mono text-[#F5F7FA]">
                  {order.slaMinutesRemaining} min
                </span>
                <span className="text-[11px] text-[#8B96A7]">/ {order.totalSlaMinutes}m total</span>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#11161D] border border-[#252D38]">
              <span className="text-[11px] text-[#8B96A7] block mb-1">Current Status</span>
              <div className="flex items-center space-x-1.5 mt-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                <span className="text-xs font-bold font-mono uppercase text-cyan-300">
                  {order.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* Requested Items & Stock Availability */}
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B96A7]">
              Order Items & Stock Allocation
            </span>

            {order.items.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-[#11161D] border border-[#252D38] space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-bold text-[#F5F7FA]">{item.medicineName}</div>
                    <div className="text-xs text-[#8B96A7]">{item.genericName}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono text-[#F5F7FA]">
                      {item.requestedQty} {item.unit}
                    </div>
                    <span className="text-[10px] text-cyan-400 font-mono">
                      Allocated: {item.allocatedQty} {item.unit}
                    </span>
                  </div>
                </div>

                {item.allocatedBatchNumber && (
                  <div className="pt-2 border-t border-[#252D38] flex items-center justify-between text-xs text-[#8B96A7]">
                    <span>Batch: <strong className="text-white font-mono">{item.allocatedBatchNumber}</strong></span>
                    <span>Bin: <strong className="text-cyan-300 font-mono">{item.allocatedBinId || 'B04'}</strong></span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Shortage Warning if applicable */}
          {hasShortage && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
              <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs">
                <AlertTriangle className="w-4 h-4" />
                <span>STOCK SHORTAGE DETECTED</span>
              </div>
              <div className="text-xs text-[#8B96A7] space-y-1">
                <div className="flex justify-between font-mono">
                  <span>Required: {totalRequired}</span>
                  <span>Available in Warehouse: {totalAllocated}</span>
                  <span className="text-rose-400 font-bold">Shortage: -{shortageQty}</span>
                </div>
              </div>
              <button
                onClick={handleCreateReplenishment}
                className="w-full mt-2 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Trigger Expedited Vendor Replenishment (+{shortageQty * 2} units)</span>
              </button>
            </div>
          )}

          {/* 🧠 PHARMAFLOW RECOMMENDS (Core UX Principle) */}
          <div className="p-4 rounded-xl bg-gradient-to-b from-cyan-950/30 to-[#11161D] border border-cyan-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 rounded-md bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                  <Brain className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-bold text-cyan-300 font-mono tracking-tight">
                  PHARMAFLOW RECOMMENDS
                </span>
              </div>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Confidence 99%
              </span>
            </div>

            <div className="text-sm font-bold text-[#F5F7FA] pl-1">
              {order.recommendation?.action || `Allocate ${totalAllocated} units from earliest expiring batch`}
            </div>

            <div className="space-y-1.5 pl-1">
              {order.recommendation?.reason?.map((r, i) => (
                <div key={i} className="flex items-start space-x-2 text-xs text-[#8B96A7]">
                  <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                  <span>{r}</span>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="pt-3 border-t border-cyan-500/20 flex flex-col sm:flex-row gap-2">
              <button
                id="drawer-accept-allocation-btn"
                onClick={handleAccept}
                className="flex-1 py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center space-x-2 transition-colors shadow-lg shadow-cyan-500/20"
              >
                <span>Accept Allocation & Dispatch to Picking</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setShowOverride(!showOverride)}
                className="py-2.5 px-3 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-[#252D38] text-xs font-medium text-[#8B96A7] hover:text-[#F5F7FA] transition-colors"
              >
                {showOverride ? 'Cancel Override' : 'Override...'}
              </button>
            </div>
          </div>

          {/* Override Panel */}
          {showOverride && (
            <div className="p-4 rounded-xl bg-[#0B0F14] border border-amber-500/40 space-y-3 animate-in fade-in duration-100">
              <div className="text-xs font-bold text-amber-300">
                MANUAL BATCH OVERRIDE (MANAGER AUTHORIZATION)
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#8B96A7]">Select Alternative Batch:</label>
                <select
                  value={selectedCustomBatch}
                  onChange={(e) => setSelectedCustomBatch(e.target.value)}
                  className="w-full bg-[#151B23] border border-[#252D38] text-xs text-[#F5F7FA] rounded-lg p-2.5 focus:border-cyan-500 outline-none font-mono"
                >
                  <option value="">-- Choose Batch --</option>
                  {availableBatches.map((b) => (
                    <option key={b.id} value={b.batchNumber}>
                      Batch {b.batchNumber} (Expires in {b.daysUntilExpiry}d • {b.availableQty} available • {b.binLocation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-[#8B96A7]">Reason for Override (Audit Log):</label>
                <input
                  type="text"
                  placeholder="e.g. Reserving Batch INS-24-003 for scheduled morning airlift"
                  value={overrideNotes}
                  onChange={(e) => setOverrideNotes(e.target.value)}
                  className="w-full bg-[#151B23] border border-[#252D38] text-xs text-[#F5F7FA] rounded-lg p-2.5 focus:border-cyan-500 outline-none"
                />
              </div>

              <button
                disabled={!selectedCustomBatch}
                onClick={handleOverrideSubmit}
                className="w-full py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold transition-colors disabled:opacity-40"
              >
                Confirm Manual Allocation Override
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
