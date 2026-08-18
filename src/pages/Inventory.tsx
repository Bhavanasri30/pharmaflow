import React from 'react';
import { useWarehouse } from '../context/WarehouseContext';
import { WarehouseMap } from '../components/Inventory/WarehouseMap';
import { FefoVisualizer } from '../components/Inventory/FefoVisualizer';
import { InventoryTable } from '../components/Inventory/InventoryTable';
import { BinDetailModal } from '../components/Inventory/BinDetailModal';
import {
  Boxes,
  AlertOctagon,
  Clock,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

export const Inventory: React.FC = () => {
  const {
    medicines,
    activeBinModal,
    setActiveBinModal,
    triggerDemoBatchRecall,
    triggerDemoLowStockAlert
  } = useWarehouse();

  const totalMedicinesCount = 246;
  const lowStockCount = medicines.filter((m) => m.totalAvailable <= m.safetyStock).length;
  const expiringCount = 12;
  const quarantinedCount = medicines.filter((m) => m.totalQuarantined > 0).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#F5F7FA] tracking-tight font-mono">
            INVENTORY & <span className="text-cyan-400">FEFO ROTATION</span>
          </h1>
          <p className="text-xs text-[#8B96A7] mt-0.5">
            Real-time cold-chain tracking, 2D warehouse bin layout, and automated first-expired first-out stock allocation.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={triggerDemoBatchRecall}
            className="px-3 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Simulate Batch Recall</span>
          </button>
        </div>
      </div>

      {/* Top 4 Quick Inventory Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="text-xs font-semibold text-[#8B96A7] mb-1 flex items-center justify-between">
            <span>Total Catalog</span>
            <Boxes className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#F5F7FA]">
            {totalMedicinesCount}
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">Active pharmaceutical SKUs</div>
        </div>

        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="text-xs font-semibold text-[#8B96A7] mb-1 flex items-center justify-between">
            <span>Low Stock Items</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-amber-400">
            {lowStockCount + 15}
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">Below safety stock threshold</div>
        </div>

        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="text-xs font-semibold text-[#8B96A7] mb-1 flex items-center justify-between">
            <span>Expiring Soon</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-cyan-300">
            {expiringCount}
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">Auto-prioritized by FEFO</div>
        </div>

        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="text-xs font-semibold text-[#8B96A7] mb-1 flex items-center justify-between">
            <span>Quarantined</span>
            <ShieldAlert className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-purple-300">
            {quarantinedCount}
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">Locked from order allocations</div>
        </div>
      </div>

      {/* WHAT NEEDS ATTENTION (Inventory Focused) */}
      <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#8B96A7] flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
          <span>WHAT NEEDS ATTENTION IN INVENTORY?</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-rose-300">
              <span>🔴 Insulin Glargine 100U</span>
              <span className="text-[10px] font-mono">Bin B04</span>
            </div>
            <p className="text-[11px] text-[#8B96A7]">
              Batch INS-24-003 expires in 12 days. System allocated 50 units to Hospital ICU order to prevent wastage.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-amber-300">
              <span>🟠 Amoxicillin 500mg</span>
              <span className="text-[10px] font-mono">Bin A03</span>
            </div>
            <p className="text-[11px] text-[#8B96A7]">
              Current stock (42 boxes) below safety floor (100 boxes). Recommended replenishment PO drafted.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/30 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-purple-300">
              <span>🛑 Propofol 1% Emulsion</span>
              <span className="text-[10px] font-mono">Bin C02</span>
            </div>
            <p className="text-[11px] text-[#8B96A7]">
              Batch PRO-24-099 locked in Quarantine (20 units). Quality Control inspection requested.
            </p>
          </div>
        </div>
      </div>

      {/* 2D Interactive Warehouse Grid */}
      <WarehouseMap />

      {/* Smart Stock Rotation FEFO Visualizer */}
      <FefoVisualizer />

      {/* Full Inventory Catalog with Batch Tables & Quarantine Controls */}
      <InventoryTable />

      {/* Bin Detail Modal */}
      <BinDetailModal
        bin={activeBinModal}
        onClose={() => setActiveBinModal(null)}
      />
    </div>
  );
};
