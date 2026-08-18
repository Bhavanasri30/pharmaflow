import React from 'react';
import { ShieldCheck, Check, Sparkles, AlertCircle, ArrowRight, Brain } from 'lucide-react';

export const FefoVisualizer: React.FC = () => {
  return (
    <div className="bg-gradient-to-r from-[#11161D] via-[#151B23] to-[#11161D] border border-cyan-500/30 rounded-xl p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#252D38]">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-[#F5F7FA] tracking-tight">SMART STOCK ROTATION (FEFO)</h3>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                AUTONOMOUS ALGORITHM
              </span>
            </div>
            <p className="text-xs text-[#8B96A7]">
              PharmaFlow automatically selects the valid batch that expires first to eliminate medicine spoilage and regulatory write-offs.
            </p>
          </div>
        </div>
      </div>

      {/* Live Visual Demonstration */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Batch A (Selected) */}
        <div className="p-4 rounded-xl bg-[#0B0F14] border-2 border-emerald-500/60 relative overflow-hidden space-y-2.5 shadow-lg shadow-emerald-500/5">
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold text-[10px] font-mono flex items-center space-x-1">
            <Check className="w-3 h-3 stroke-[3]" />
            <span>PHARMAFLOW SELECTED</span>
          </div>

          <div className="text-xs font-mono text-[#8B96A7]">MEDICINE: INSULIN GLARGINE</div>
          <div className="text-sm font-bold text-white font-mono">BATCH A (INS-24-003)</div>

          <div className="flex items-baseline justify-between text-xs pt-1">
            <span className="text-[#8B96A7]">Quantity in Bin B04:</span>
            <span className="font-mono font-bold text-white">50 units</span>
          </div>

          <div className="flex items-baseline justify-between text-xs">
            <span className="text-[#8B96A7]">Expiry Countdown:</span>
            <span className="font-mono font-bold text-emerald-400">Expires in 12 days</span>
          </div>

          {/* Expiry Bar */}
          <div className="space-y-1 pt-1">
            <div className="w-full bg-[#151B23] h-2 rounded-full overflow-hidden">
              <div className="bg-amber-500 h-full w-[88%] rounded-full"></div>
            </div>
            <div className="text-[10px] text-amber-300 font-mono flex items-center justify-between">
              <span>Short Shelf-Life</span>
              <span>Must Dispense First</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#252D38] text-[11px] text-emerald-300 flex items-center space-x-1 font-medium">
            <span>✓ Allocated to Emergency Order #1042 automatically</span>
          </div>
        </div>

        {/* Batch B (Preserved for future) */}
        <div className="p-4 rounded-xl bg-[#0B0F14] border border-[#252D38] relative space-y-2.5 opacity-80 hover:opacity-100 transition-opacity">
          <div className="text-xs font-mono text-[#8B96A7]">MEDICINE: INSULIN GLARGINE</div>
          <div className="text-sm font-bold text-white font-mono">BATCH B (INS-24-089)</div>

          <div className="flex items-baseline justify-between text-xs pt-1">
            <span className="text-[#8B96A7]">Quantity in Bin B05:</span>
            <span className="font-mono font-bold text-white">110 units</span>
          </div>

          <div className="flex items-baseline justify-between text-xs">
            <span className="text-[#8B96A7]">Expiry Countdown:</span>
            <span className="font-mono font-bold text-cyan-400">Expires in 6 months (195d)</span>
          </div>

          {/* Expiry Bar */}
          <div className="space-y-1 pt-1">
            <div className="w-full bg-[#151B23] h-2 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full w-[25%] rounded-full"></div>
            </div>
            <div className="text-[10px] text-cyan-300 font-mono flex items-center justify-between">
              <span>Long Shelf-Life</span>
              <span>Preserved in Cold Vault</span>
            </div>
          </div>

          <div className="pt-2 border-t border-[#252D38] text-[11px] text-[#8B96A7] flex items-center space-x-1">
            <span>Held in reserve for subsequent hospital deliveries</span>
          </div>
        </div>
      </div>
    </div>
  );
};
