import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  Activity,
  Bell,
  Volume2,
  VolumeX,
  Play,
  Pause,
  AlertTriangle,
  Zap,
  ShieldAlert,
  Package,
  Wrench,
  CheckCircle,
  Clock,
  Sparkles
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    alerts,
    soundOn,
    toggleSound,
    autoSimulate,
    toggleAutoSimulate,
    socketStatus,
    triggerDemoEmergencyOrder,
    triggerDemoDamagedStock,
    triggerDemoBatchRecall,
    triggerDemoLowStockAlert,
    triggerDemoResolvePackingDelay,
    setActiveTab,
  } = useWarehouse();

  const [showDemoMenu, setShowDemoMenu] = useState(false);
  const unresolvedAlerts = alerts.filter((a) => !a.resolved);

  return (
    <header className="h-16 bg-[#11161D] border-b border-[#252D38] px-4 md:px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Brand & Live status */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-black text-lg">
            💊
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold tracking-tight text-lg text-white font-mono">PHARMA<span className="text-cyan-400">FLOW</span></span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                v2.4 PROD
              </span>
            </div>
            <p className="text-[11px] text-[#8B96A7] hidden sm:block">Autonomous Distribution & Order Fulfillment</p>
          </div>
        </div>

        {/* Live heartbeat & Socket status indicator */}
        <div className="hidden lg:flex items-center space-x-3 pl-4 border-l border-[#252D38]">
          <div className="flex items-center space-x-1.5">
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full ${
                  socketStatus === 'LIVE'
                    ? 'bg-emerald-400 opacity-75'
                    : socketStatus === 'RECONNECTING'
                    ? 'bg-amber-400 opacity-75'
                    : 'bg-rose-400 opacity-75'
                }`}
              ></span>
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  socketStatus === 'LIVE'
                    ? 'bg-emerald-500'
                    : socketStatus === 'RECONNECTING'
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
              ></span>
            </span>
            <span
              className={`text-[11px] font-mono font-semibold ${
                socketStatus === 'LIVE'
                  ? 'text-emerald-400'
                  : socketStatus === 'RECONNECTING'
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {socketStatus === 'LIVE' ? '🟢 LIVE' : socketStatus === 'RECONNECTING' ? '🟡 RECONNECTING' : '🔴 OFFLINE'}
            </span>
          </div>

          <span className="text-xs font-mono font-medium text-[#8B96A7]">
            {autoSimulate ? '● AUTONOMOUS ENGINE' : '⏸ PAUSED'}
          </span>
        </div>
      </div>

      {/* Center / Right controls */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Demo Mode Quick Simulations (Hackathon Presentation tool) */}
        <div className="relative">
          <button
            id="demo-mode-trigger-button"
            onClick={() => setShowDemoMenu(!showDemoMenu)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-medium transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-semibold">Simulate Event</span>
            <span className="text-[10px] bg-cyan-400/20 px-1 py-0.2 rounded text-cyan-200">DEMO</span>
          </button>

          {showDemoMenu && (
            <div className="absolute right-0 mt-2 w-72 bg-[#151B23] border border-[#252D38] rounded-xl shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-2 py-1.5 border-b border-[#252D38] mb-1 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B96A7]">Simulate Operational Events</span>
                <span className="text-[10px] text-cyan-400 font-mono">Live Demo</span>
              </div>
              
              <button
                onClick={() => {
                  triggerDemoEmergencyOrder();
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#252D38]/60 text-xs text-white flex items-center space-x-2.5 transition-colors"
              >
                <div className="w-6 h-6 rounded bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0">
                  🚨
                </div>
                <div>
                  <div className="font-semibold text-rose-300">Emergency ICU Order</div>
                  <div className="text-[10px] text-[#8B96A7]">Auto-priority boost & instant FEFO allocation</div>
                </div>
              </button>

              <button
                onClick={() => {
                  triggerDemoDamagedStock();
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#252D38]/60 text-xs text-white flex items-center space-x-2.5 transition-colors"
              >
                <div className="w-6 h-6 rounded bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                  ⚠️
                </div>
                <div>
                  <div className="font-semibold text-amber-300">Picker Damaged Stock</div>
                  <div className="text-[10px] text-[#8B96A7]">Auto-quarantines & finds clean replacement</div>
                </div>
              </button>

              <button
                onClick={() => {
                  triggerDemoBatchRecall();
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#252D38]/60 text-xs text-white flex items-center space-x-2.5 transition-colors"
              >
                <div className="w-6 h-6 rounded bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
                  🛑
                </div>
                <div>
                  <div className="font-semibold text-purple-300">Urgent Batch Recall</div>
                  <div className="text-[10px] text-[#8B96A7]">FDA Class II lock & order re-allocation</div>
                </div>
              </button>

              <button
                onClick={() => {
                  triggerDemoLowStockAlert();
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#252D38]/60 text-xs text-white flex items-center space-x-2.5 transition-colors"
              >
                <div className="w-6 h-6 rounded bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                  📦
                </div>
                <div>
                  <div className="font-semibold text-blue-300">Critical Low Stock Alert</div>
                  <div className="text-[10px] text-[#8B96A7]">Breaches safety threshold & triggers PO</div>
                </div>
              </button>

              <button
                onClick={() => {
                  triggerDemoResolvePackingDelay();
                  setShowDemoMenu(false);
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#252D38]/60 text-xs text-white flex items-center space-x-2.5 transition-colors"
              >
                <div className="w-6 h-6 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  ✓
                </div>
                <div>
                  <div className="font-semibold text-emerald-300">Resolve Station 2 Delay</div>
                  <div className="text-[10px] text-[#8B96A7]">Clears printer backlog & restores conveyor</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Autonomous Tick Toggle */}
        <button
          onClick={toggleAutoSimulate}
          title={autoSimulate ? 'Pause Autonomous Simulation' : 'Resume Autonomous Simulation'}
          className={`p-2 rounded-lg border text-xs flex items-center space-x-1.5 transition-colors ${
            autoSimulate
              ? 'bg-[#151B23] border-[#252D38] text-emerald-400 hover:border-emerald-500/50'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          {autoSimulate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span className="hidden md:inline font-mono">{autoSimulate ? 'Auto: ON' : 'Auto: PAUSED'}</span>
        </button>

        {/* Audio / Terminal Beep toggle */}
        <button
          onClick={toggleSound}
          title={soundOn ? 'Mute Warehouse Sound FX' : 'Enable Warehouse Sound FX'}
          className="p-2 rounded-lg bg-[#151B23] border border-[#252D38] text-[#8B96A7] hover:text-white hover:border-[#3B4656] transition-colors"
        >
          {soundOn ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {/* Notifications / Alerts button */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className="relative p-2 rounded-lg bg-[#151B23] border border-[#252D38] text-[#8B96A7] hover:text-white hover:border-[#3B4656] transition-colors"
        >
          <Bell className="w-4 h-4" />
          {unresolvedAlerts.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
              {unresolvedAlerts.length}
            </span>
          )}
        </button>

        {/* User profile / Station badge */}
        <div className="hidden sm:flex items-center space-x-2 pl-2 border-l border-[#252D38]">
          <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold text-cyan-300">
            DR
          </div>
          <div className="text-left text-xs">
            <div className="font-medium text-[#F5F7FA] leading-none">D. Reynolds</div>
            <div className="text-[10px] text-cyan-400/90 leading-tight">Lead Ops Manager</div>
          </div>
        </div>
      </div>
    </header>
  );
};
