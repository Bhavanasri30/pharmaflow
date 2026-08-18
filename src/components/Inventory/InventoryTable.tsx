import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { Medicine, Batch } from '../../types';
import {
  Search,
  Filter,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Clock,
  CheckCircle,
  Thermometer,
  Layers
} from 'lucide-react';

export const InventoryTable: React.FC = () => {
  const { medicines, reorderMedicineStock, quarantineBatch, releaseBatch } = useWarehouse();
  const [activeTab, setActiveTab] = useState<'all' | 'expiring' | 'quarantine' | 'low_stock'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredMedicines = medicines.filter((med) => {
    const matchesSearch =
      med.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.genericName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      med.batches.some((b) => b.batchNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (activeTab === 'expiring') {
      return med.batches.some((b) => b.daysUntilExpiry <= 90 && b.status !== 'quarantined');
    }
    if (activeTab === 'quarantine') {
      return med.totalQuarantined > 0 || med.batches.some((b) => b.status === 'quarantined');
    }
    if (activeTab === 'low_stock') {
      return med.totalAvailable <= med.safetyStock;
    }
    return true;
  });

  return (
    <div className="bg-[#151B23] border border-[#252D38] rounded-xl p-4 sm:p-5 space-y-4">
      {/* Search & Sub-Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-[#252D38]">
        {/* Sub-tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto py-0.5">
          {[
            { id: 'all', label: 'All Medicines' },
            { id: 'expiring', label: '⏳ Expiry Monitor (<90d)' },
            { id: 'quarantine', label: '🛑 Quarantine & Recalls' },
            { id: 'low_stock', label: '📦 Low Stock Reorders' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-[#11161D] text-[#8B96A7] hover:text-[#F5F7FA] border border-[#252D38]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#8B96A7] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search medicine, SKU, batch..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 bg-[#0B0F14] border border-[#252D38] rounded-lg text-xs text-[#F5F7FA] placeholder-[#8B96A7] focus:border-cyan-500 outline-none"
          />
        </div>
      </div>

      {/* Medicines & Batches List */}
      <div className="space-y-3">
        {filteredMedicines.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#8B96A7]">
            No medicine records found for this view.
          </div>
        ) : (
          filteredMedicines.map((med) => {
            const isLowStock = med.totalAvailable <= med.safetyStock;
            const hasQuarantine = med.totalQuarantined > 0;

            return (
              <div
                key={med.id}
                id={`medicine-card-${med.id}`}
                className="p-4 rounded-xl bg-[#11161D] border border-[#252D38] space-y-3"
              >
                {/* Medicine Title Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-xs text-cyan-400">{med.sku}</span>
                      <span className="text-sm font-bold text-[#F5F7FA]">{med.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                        {med.scheduleClass}
                      </span>
                    </div>
                    <div className="text-xs text-[#8B96A7] mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{med.genericName}</span>
                      <span>•</span>
                      <span>{med.dosageForm}</span>
                      <span>•</span>
                      <span className="text-cyan-300/80">{med.temperatureRequirement}</span>
                    </div>
                  </div>

                  {/* Stock Counters */}
                  <div className="flex items-center space-x-3 text-xs">
                    <div className="text-right">
                      <div className="text-[10px] text-[#8B96A7] uppercase font-mono">Available Stock</div>
                      <div className={`font-mono font-bold text-sm ${isLowStock ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {med.totalAvailable} {med.unit}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] text-[#8B96A7] uppercase font-mono">Safety Floor</div>
                      <div className="font-mono font-bold text-sm text-[#8B96A7]">
                        {med.safetyStock} {med.unit}
                      </div>
                    </div>

                    {isLowStock && (
                      <button
                        onClick={() => reorderMedicineStock(med.id, 150)}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-semibold text-xs flex items-center space-x-1 transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Reorder (+150)</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Batches Table (FEFO View) */}
                <div className="bg-[#0B0F14] rounded-lg border border-[#252D38] overflow-hidden">
                  <div className="px-3 py-2 bg-[#151B23]/60 border-b border-[#252D38] text-[10px] font-mono uppercase text-[#8B96A7] grid grid-cols-6 gap-2">
                    <span className="col-span-2">Batch Number & Expiry (FEFO Order)</span>
                    <span>Location</span>
                    <span>Available / Total</span>
                    <span>Status</span>
                    <span className="text-right">Safety Action</span>
                  </div>

                  <div className="divide-y divide-[#252D38]">
                    {med.batches.map((batch) => {
                      const isQuarantined = batch.status === 'quarantined';
                      const isExpiring = batch.daysUntilExpiry <= 30;

                      return (
                        <div
                          key={batch.id}
                          className={`px-3 py-2.5 text-xs grid grid-cols-6 gap-2 items-center ${
                            isQuarantined ? 'bg-purple-500/5' : isExpiring ? 'bg-amber-500/5' : ''
                          }`}
                        >
                          {/* Batch & Expiry */}
                          <div className="col-span-2">
                            <div className="font-mono font-bold text-white flex items-center space-x-1.5">
                              <span>Batch {batch.batchNumber}</span>
                              {batch.daysUntilExpiry <= 15 && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono font-bold">
                                  FEFO PRIORITY
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#8B96A7] flex items-center space-x-1">
                              <Clock className="w-3 h-3 text-cyan-400" />
                              <span>Expires: {batch.expiryDate}</span>
                              <strong className={`font-mono ml-1 ${isExpiring ? 'text-amber-400' : 'text-[#8B96A7]'}`}>
                                ({batch.daysUntilExpiry} days)
                              </strong>
                            </div>
                          </div>

                          {/* Location */}
                          <div className="font-mono text-cyan-300 text-[11px]">
                            {batch.binLocation}
                          </div>

                          {/* Quantities */}
                          <div className="font-mono">
                            <span className="font-bold text-white">{batch.availableQty}</span>
                            <span className="text-[#8B96A7]"> / {batch.totalQty} {med.unit}</span>
                          </div>

                          {/* Status */}
                          <div>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                                batch.status === 'active'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : batch.status === 'expiring_soon'
                                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                  : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                              }`}
                            >
                              {batch.status.replace('_', ' ')}
                            </span>
                          </div>

                          {/* Quarantine Action */}
                          <div className="text-right">
                            {isQuarantined ? (
                              <button
                                onClick={() => releaseBatch(batch.batchNumber)}
                                className="px-2 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition-colors"
                              >
                                Release Batch
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  quarantineBatch(
                                    batch.batchNumber,
                                    `Manager initiated safety hold on Batch ${batch.batchNumber}`
                                  )
                                }
                                className="px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-[11px] font-semibold transition-colors"
                              >
                                Quarantine
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
