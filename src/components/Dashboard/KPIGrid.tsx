import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { ClipboardList, CheckCircle2, AlertOctagon, Users } from 'lucide-react';

export const KPIGrid: React.FC = () => {
  const { orders, alerts, medicines, setActiveTab } = useWarehouse();

  const activeOrdersCount = orders.filter((o) => o.status !== 'dispatched').length;
  const fulfilledCount = 342; // fulfilled today counter
  const unresolvedAlertsCount = alerts.filter((a) => !a.resolved).length;
  const activePickersCount = '14 / 16';

  const kpis = [
    {
      id: 'active-orders',
      label: 'Active Orders',
      value: activeOrdersCount,
      subtext: '4 in picking / 2 queued',
      icon: ClipboardList,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10 border-cyan-500/20',
      onClick: () => setActiveTab('orders'),
    },
    {
      id: 'fulfilled-today',
      label: 'Fulfilled Today',
      value: fulfilledCount,
      subtext: '94.8% on-time SLA rate',
      icon: CheckCircle2,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/20',
      onClick: () => setActiveTab('analytics'),
    },
    {
      id: 'stock-alerts',
      label: 'Stock Alerts',
      value: unresolvedAlertsCount,
      subtext: unresolvedAlertsCount > 0 ? 'Requires attention' : 'All clear',
      icon: AlertOctagon,
      color: unresolvedAlertsCount > 0 ? 'text-rose-400' : 'text-slate-400',
      bgColor: unresolvedAlertsCount > 0 ? 'bg-rose-500/10 border-rose-500/30' : 'bg-slate-800/40 border-slate-700/50',
      onClick: () => setActiveTab('dashboard'),
      pulse: unresolvedAlertsCount > 0,
    },
    {
      id: 'active-pickers',
      label: 'Active Pickers',
      value: activePickersCount,
      subtext: 'Aisles A, B, C & D',
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/20',
      onClick: () => setActiveTab('picker'),
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <button
            key={kpi.id}
            id={`kpi-card-${kpi.id}`}
            onClick={kpi.onClick}
            className={`p-4 rounded-xl bg-[#151B23] border border-[#252D38] hover:border-[#3B4656] text-left transition-all duration-150 relative overflow-hidden group ${
              kpi.pulse ? 'ring-1 ring-rose-500/30' : ''
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#8B96A7] group-hover:text-[#F5F7FA] transition-colors">
                {kpi.label}
              </span>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center border ${kpi.bgColor}`}>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
            </div>

            <div className="flex items-baseline space-x-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[#F5F7FA] tracking-tight">
                {kpi.value}
              </span>
            </div>

            <div className="text-[11px] text-[#8B96A7] mt-1 flex items-center space-x-1">
              <span>{kpi.subtext}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
