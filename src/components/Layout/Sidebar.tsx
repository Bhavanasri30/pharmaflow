import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  LayoutDashboard,
  Boxes,
  ClipboardList,
  Smartphone,
  BarChart3,
  Thermometer,
  ShieldCheck,
  Zap,
  AlertCircle
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    alerts,
    orders,
    pickWave,
    medicines
  } = useWarehouse();

  const unresolvedAlerts = alerts.filter((a) => !a.resolved);
  const criticalOrders = orders.filter((o) => o.priority === 'critical');
  const lowStockCount = medicines.filter((m) => m.totalAvailable <= m.safetyStock).length;
  const isPickWaveActive = pickWave.status === 'in_progress';

  const navItems = [
    {
      id: 'dashboard',
      label: 'Command Center',
      icon: LayoutDashboard,
      badge: unresolvedAlerts.length > 0 ? `${unresolvedAlerts.length} Alerts` : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: ClipboardList,
      badge: criticalOrders.length > 0 ? `${criticalOrders.length} Critical` : `${orders.length}`,
      badgeColor: criticalOrders.length > 0 ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' : 'bg-slate-800 text-slate-300 border-slate-700',
    },
    {
      id: 'inventory',
      label: 'Inventory & Bins',
      icon: Boxes,
      badge: lowStockCount > 0 ? `${lowStockCount} Low` : undefined,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    },
    {
      id: 'picker',
      label: 'Picker Terminal',
      icon: Smartphone,
      badge: isPickWaveActive ? 'Wave #208' : 'Ready',
      badgeColor: isPickWaveActive ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30 animate-pulse' : 'bg-slate-800 text-slate-300 border-slate-700',
    },
    {
      id: 'analytics',
      label: 'Analytics & SLA',
      icon: BarChart3,
      badge: '94.8%',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    }
  ] as const;

  return (
    <aside className="w-64 bg-[#11161D] border-r border-[#252D38] flex flex-col justify-between shrink-0 hidden md:flex h-[calc(100vh-4rem)] sticky top-16 select-none">
      {/* Top Nav items */}
      <div className="p-3 space-y-1">
        <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#8B96A7]">
          Warehouse Operations
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`sidebar-nav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 shadow-sm'
                  : 'text-[#8B96A7] hover:text-[#F5F7FA] hover:bg-[#151B23] border border-transparent'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-[#8B96A7]'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border font-medium ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Status / Hardware Sensors Card */}
      <div className="p-3 m-3 rounded-xl bg-[#151B23] border border-[#252D38] space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#8B96A7] flex items-center space-x-1.5">
            <Thermometer className="w-3.5 h-3.5 text-cyan-400" />
            <span>Cold Vault Temp</span>
          </span>
          <span className="font-mono text-xs font-bold text-emerald-400">4.2°C <span className="text-[10px] text-emerald-500/80">NORMAL</span></span>
        </div>

        <div className="w-full bg-[#0B0F14] h-1.5 rounded-full overflow-hidden">
          <div className="bg-gradient-to-r from-cyan-500 to-emerald-500 h-full w-[42%] rounded-full"></div>
        </div>

        <div className="pt-2 border-t border-[#252D38] flex items-center justify-between text-[11px] text-[#8B96A7]">
          <span className="flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>FEFO Compliance</span>
          </span>
          <span className="font-mono font-bold text-[#F5F7FA]">99.4%</span>
        </div>
      </div>
    </aside>
  );
};
