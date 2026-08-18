import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  MapPin,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Smartphone,
  Navigation,
  ArrowRight,
  RefreshCw,
  Box,
  Clock,
  Volume2
} from 'lucide-react';

export const PickerTerminal: React.FC = () => {
  const {
    pickWave,
    pickerConfirmItem,
    pickerReportMissingItem,
    pickerReportDamagedItem,
    pickerRerouteItem,
    resetPickWave
  } = useWarehouse();

  const [activeException, setActiveException] = useState<{
    itemId: string;
    type: 'missing' | 'damaged';
    alternativeBin: string;
    alternativeBatch: string;
    availableQty: number;
  } | null>(null);

  const [deviceFrameMode, setDeviceFrameMode] = useState<boolean>(false);

  const currentItem = pickWave.items[pickWave.currentStepIndex];
  const completedCount = pickWave.items.filter((i) => i.completed).length;
  const totalCount = pickWave.items.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  const handleConfirm = () => {
    if (currentItem) {
      pickerConfirmItem(currentItem.id);
      setActiveException(null);
    }
  };

  const handleReportMissing = () => {
    if (currentItem) {
      const result = pickerReportMissingItem(currentItem.id);
      if (result) {
        setActiveException({
          itemId: currentItem.id,
          type: 'missing',
          ...result,
        });
      }
    }
  };

  const handleReportDamaged = () => {
    if (currentItem) {
      const result = pickerReportDamagedItem(currentItem.id);
      if (result) {
        setActiveException({
          itemId: currentItem.id,
          type: 'damaged',
          ...result,
        });
      }
    }
  };

  const handleReroute = () => {
    if (activeException && currentItem) {
      pickerRerouteItem(
        activeException.itemId,
        activeException.alternativeBin,
        activeException.alternativeBatch
      );
      setActiveException(null);
    }
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Top Bar with Mode Toggle & Picker info */}
      <div className="flex items-center justify-between bg-[#151B23] p-3.5 rounded-xl border border-[#252D38]">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold font-mono text-xs">
            P-01
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center space-x-2">
              <span>{pickWave.pickerName}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                ONLINE
              </span>
            </div>
            <div className="text-[11px] text-[#8B96A7]">Zebra TC57x Rugged Handheld Scanner</div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setDeviceFrameMode(!deviceFrameMode)}
            className="px-3 py-1.5 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-[#252D38] text-xs font-medium text-[#8B96A7] hover:text-[#F5F7FA] transition-colors flex items-center space-x-1.5"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{deviceFrameMode ? 'Wide View' : 'Mobile Scanner Frame'}</span>
          </button>

          <button
            onClick={resetPickWave}
            title="Reset Wave for demo"
            className="p-1.5 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-[#252D38] text-[#8B96A7] hover:text-white transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Terminal Container */}
      <div className={`mx-auto transition-all ${deviceFrameMode ? 'max-w-md' : 'max-w-xl'}`}>
        <div className="bg-[#151B23] border-2 border-[#252D38] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          {/* Wave Header */}
          <div className="p-4 bg-[#11161D] border-b border-[#252D38] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="font-mono font-extrabold text-sm text-cyan-300">
                  {pickWave.waveNumber}
                </span>
                <span className="text-[11px] text-[#8B96A7]">({pickWave.items.length} Stop Pick Path)</span>
              </div>
              <span className="text-xs font-mono font-bold text-[#F5F7FA]">
                {completedCount} / {totalCount} Completed
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-[#0B0F14] h-2.5 rounded-full overflow-hidden border border-[#252D38]">
              <div
                className="bg-gradient-to-r from-cyan-500 to-emerald-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>

          {/* Body Content */}
          {pickWave.status === 'completed' || !currentItem ? (
            /* Completed Wave State */
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white font-mono">PICK WAVE COMPLETED</h3>
                <p className="text-xs text-[#8B96A7] mt-1 max-w-xs mx-auto">
                  All 4 items successfully picked, verified, and transferred to <strong>Packing Station 1</strong>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#11161D] border border-[#252D38] text-xs font-mono text-left space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#8B96A7]">Wave Accuracy:</span>
                  <span className="text-emerald-400 font-bold">100% (FEFO Verified)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B96A7]">Total Elapsed Time:</span>
                  <span className="text-white font-bold">4.8 minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8B96A7]">Destination Conveyor:</span>
                  <span className="text-cyan-300 font-bold">Station 1 (Maria S.)</span>
                </div>
              </div>

              <button
                onClick={resetPickWave}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs font-mono tracking-wider uppercase transition-colors"
              >
                Start Next Assigned Wave #209
              </button>
            </div>
          ) : (
            /* Active Task Card */
            <div className="p-5 space-y-5">
              {/* NEXT LOCATION BANNER */}
              <div className="p-4 rounded-xl bg-[#0B0F14] border-2 border-cyan-500/40 text-center space-y-1 relative overflow-hidden">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-400">
                  NEXT PICK LOCATION
                </div>
                <div className="text-2xl sm:text-3xl font-black font-mono text-[#F5F7FA] tracking-tight">
                  {currentItem.binLocation.toUpperCase()}
                </div>
                <div className="text-[11px] text-[#8B96A7] font-mono">
                  Order #{currentItem.orderNumber} • {currentItem.customerName}
                </div>
              </div>

              {/* MEDICINE & QUANTITY DETAILS */}
              <div className="p-4 rounded-xl bg-[#11161D] border border-[#252D38] space-y-3">
                <div>
                  <div className="text-xs text-[#8B96A7] font-mono uppercase">Target Medicine</div>
                  <div className="text-lg font-black text-[#F5F7FA] leading-tight mt-0.5">
                    {currentItem.medicineName}
                  </div>
                  <div className="text-xs text-[#8B96A7]">{currentItem.dosageForm}</div>
                </div>

                <div className="p-3 rounded-lg bg-[#0B0F14] border border-[#252D38] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-[#8B96A7] block">Required Pick</span>
                    <span className="text-2xl font-black font-mono text-cyan-400">
                      {currentItem.quantity} <span className="text-sm font-normal text-white">{currentItem.unit.toUpperCase()}</span>
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-mono uppercase text-[#8B96A7] block">FEFO Batch</span>
                    <span className="text-xs font-bold font-mono text-white block">
                      {currentItem.batchNumber}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      Exp: {currentItem.expiryDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* EXCEPTION PROMPT IF ACTIVE */}
              {activeException && (
                <div className="p-4 rounded-xl bg-amber-500/10 border-2 border-amber-500/40 space-y-3 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center space-x-2 text-amber-300 font-bold text-xs">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span>
                      {activeException.type === 'missing' ? 'ALTERNATIVE STOCK LOCATED' : 'STOCK QUARANTINED & REPLACEMENT FOUND'}
                    </span>
                  </div>

                  <div className="text-xs text-[#F5F7FA] space-y-1">
                    <p className="leading-snug">
                      PharmaFlow scanned adjacent racks and located <strong>{activeException.availableQty} units</strong> of clean inventory.
                    </p>
                    <div className="p-2.5 rounded-lg bg-[#0B0F14] border border-amber-500/30 text-xs font-mono">
                      <div>📍 New Target: <strong className="text-cyan-300">{activeException.alternativeBin}</strong></div>
                      <div>📦 Batch: <strong className="text-white">{activeException.alternativeBatch}</strong></div>
                      <div>🚶 Walking distance: <strong className="text-emerald-400">+14 meters</strong></div>
                    </div>
                  </div>

                  <button
                    id="picker-reroute-btn"
                    onClick={handleReroute}
                    className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs font-mono uppercase tracking-wider flex items-center justify-center space-x-2 transition-colors shadow-lg shadow-amber-500/20"
                  >
                    <span>🔄 Reroute Me Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* PRIMARY ACTION BUTTON */}
              <button
                id="picker-confirm-pick-btn"
                onClick={handleConfirm}
                className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm font-mono uppercase tracking-wider flex items-center justify-center space-x-2 transition-colors shadow-xl shadow-emerald-500/20 active:scale-[0.98]"
              >
                <CheckCircle2 className="w-5 h-5 stroke-[3]" />
                <span>CONFIRM PICK & SCAN BARCODE</span>
              </button>

              {/* SECONDARY EXCEPTION BUTTONS */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#252D38]">
                <button
                  id="picker-item-missing-btn"
                  onClick={handleReportMissing}
                  className="py-2.5 px-3 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>ITEM MISSING</span>
                </button>

                <button
                  id="picker-item-damaged-btn"
                  onClick={handleReportDamaged}
                  className="py-2.5 px-3 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>ITEM DAMAGED</span>
                </button>
              </div>

              {/* Dynamic Optimized Route Mini Map */}
              <div className="pt-2">
                <div className="text-[10px] font-mono uppercase text-[#8B96A7] mb-1.5 flex items-center justify-between">
                  <span>Optimized Walk Path: Wave #208</span>
                  <span className="text-cyan-400">TSP Minimized</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono bg-[#0B0F14] p-2.5 rounded-lg border border-[#252D38]">
                  <span className="text-emerald-400 font-bold">1. Aisle A (Done ✓)</span>
                  <span className="text-[#8B96A7]">→</span>
                  <span className="text-cyan-300 font-bold animate-pulse">2. Aisle B (Now)</span>
                  <span className="text-[#8B96A7]">→</span>
                  <span className="text-[#8B96A7]">3. Aisle C</span>
                  <span className="text-[#8B96A7]">→</span>
                  <span className="text-[#8B96A7]">4. Packing 1</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
