import React from 'react';
import { useWarehouse } from '../context/WarehouseContext';
import { KPIGrid } from '../components/Dashboard/KPIGrid';
import { AttentionPanel } from '../components/Dashboard/AttentionPanel';
import { DecisionTimeline } from '../components/Dashboard/DecisionTimeline';
import { WarehouseStatus } from '../components/Dashboard/WarehouseStatus';
import { Sparkles, Activity, ShieldCheck, Zap } from 'lucide-react';

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-5 pb-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#F5F7FA] tracking-tight font-mono">
            COMMAND <span className="text-cyan-400">CENTER</span>
          </h1>
          <p className="text-xs text-[#8B96A7] mt-0.5">
            Good morning, Manager. Here's what's happening in your pharmaceutical warehouse right now.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-[#151B23] border border-[#252D38] text-cyan-300 flex items-center space-x-1.5">
            <Zap className="w-3.5 h-3.5 text-cyan-400" />
            <span>FEFO Auto-Allocation: <strong>ACTIVE</strong></span>
          </span>
        </div>
      </div>

      {/* 4 Compact KPIs */}
      <KPIGrid />

      {/* Needs Attention Panel (Most important) */}
      <AttentionPanel />

      {/* Two Column Grid: Decisions Timeline & Warehouse Physical Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: What PharmaFlow Decided */}
        <DecisionTimeline />

        {/* Right: Warehouse Status (Aisles & Packing Stations) */}
        <WarehouseStatus />
      </div>
    </div>
  );
};
