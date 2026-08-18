import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Clock,
  Package,
  Layers,
  CheckCircle2
} from 'lucide-react';

export const AttentionPanel: React.FC = () => {
  const {
    alerts,
    resolveAlert,
    setActiveTab,
    setActiveOrderDrawer,
    orders,
    medicines
  } = useWarehouse();

  const unresolvedAlerts = alerts.filter((a) => !a.resolved);

  const handleAction = (alert: typeof alerts[0]) => {
    if (alert.actionType === 'review_order' && alert.targetId) {
      const order = orders.find((o) => o.id === alert.targetId);
      if (order) {
        setActiveOrderDrawer(order);
        setActiveTab('orders');
      } else {
        setActiveTab('orders');
      }
    } else if (alert.actionType === 'view_stock') {
      setActiveTab('inventory');
    } else if (alert.actionType === 'quarantine_batch') {
      setActiveTab('inventory');
    } else if (alert.actionType === 'investigate_delay') {
      setActiveTab('analytics');
    }
  };

  return (
    <section className="bg-[#151B23] border border-[#252D38] rounded-xl p-4 sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></div>
          <h2 className="text-base font-bold text-[#F5F7FA] tracking-tight flex items-center space-x-2">
            <span>NEEDS ATTENTION</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono border border-rose-500/30">
              {unresolvedAlerts.length} Actionable
            </span>
          </h2>
        </div>
        <span className="text-xs text-[#8B96A7]">Only critical operational exceptions</span>
      </div>

      {/* Alert List or All Clear State */}
      {unresolvedAlerts.length === 0 ? (
        <div className="py-8 text-center rounded-lg bg-[#0B0F14]/50 border border-[#252D38] flex flex-col items-center justify-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          <div className="text-sm font-semibold text-emerald-300">All Warehouse Systems Optimal</div>
          <div className="text-xs text-[#8B96A7]">No active exceptions or blocked orders requiring human intervention.</div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {unresolvedAlerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            return (
              <div
                key={alert.id}
                id={`attention-item-${alert.id}`}
                className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                  isCritical
                    ? 'bg-rose-500/5 border-rose-500/30 hover:border-rose-500/50'
                    : 'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/50'
                }`}
              >
                {/* Left content */}
                <div className="flex items-start space-x-3">
                  <div
                    className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center mt-0.5 border ${
                      isCritical
                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                        : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                    }`}
                  >
                    {isCritical ? <AlertCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-[#F5F7FA]">{alert.title}</span>
                      <span className="text-[10px] font-mono text-[#8B96A7]">{alert.timestamp}</span>
                    </div>
                    <p className="text-xs text-[#8B96A7] mt-0.5 max-w-2xl leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#11161D] hover:bg-[#252D38] border border-[#252D38] text-[11px] font-medium text-[#8B96A7] hover:text-[#F5F7FA] transition-colors"
                  >
                    Dismiss
                  </button>
                  
                  <button
                    onClick={() => handleAction(alert)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
                      isCritical
                        ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/40 text-rose-200'
                        : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <span>{alert.actionLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
