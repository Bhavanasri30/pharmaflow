import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  Brain,
  Zap,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
  MapPin,
  TrendingUp,
  Filter
} from 'lucide-react';

export const DecisionTimeline: React.FC = () => {
  const { decisions, setActiveTab, setActiveOrderDrawer, orders } = useWarehouse();
  const [filterType, setFilterType] = useState<string>('all');

  const filteredDecisions = decisions.filter((d) => {
    if (filterType === 'all') return true;
    if (filterType === 'fefo') return d.type === 'fefo_selection' || d.badge.includes('FEFO');
    if (filterType === 'priority') return d.type === 'priority_boost' || d.badge.includes('Priority');
    if (filterType === 'quarantine') return d.type === 'stock_quarantine' || d.type === 'recall_lockout';
    if (filterType === 'routing') return d.type === 'route_optimization' || d.type === 'alternative_reroute';
    return true;
  });

  const handleDecisionClick = (decision: typeof decisions[0]) => {
    if (decision.relatedOrderId) {
      const order = orders.find((o) => o.orderNumber === decision.relatedOrderId || o.id === decision.relatedOrderId);
      if (order) {
        setActiveOrderDrawer(order);
        setActiveTab('orders');
      }
    } else if (decision.relatedMedicine) {
      setActiveTab('inventory');
    }
  };

  return (
    <section className="bg-[#151B23] border border-[#252D38] rounded-xl p-4 sm:p-5 flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-[#252D38]">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#F5F7FA] tracking-tight flex items-center space-x-2">
              <span>WHAT PHARMAFLOW DECIDED</span>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                AUTONOMOUS STREAM
              </span>
            </h2>
            <p className="text-xs text-[#8B96A7]">Autonomous real-time decisions, reasoning & safety locks</p>
          </div>
        </div>

        {/* Filter pills */}
        <div className="flex items-center space-x-1 overflow-x-auto py-0.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'fefo', label: 'FEFO Expiry' },
            { id: 'priority', label: 'Priority' },
            { id: 'routing', label: 'Routing' },
            { id: 'quarantine', label: 'Safety Lock' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterType(f.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors shrink-0 ${
                filterType === f.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-[#11161D] text-[#8B96A7] hover:text-[#F5F7FA] border border-[#252D38]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline entries */}
      <div className="space-y-3 flex-1 overflow-y-auto max-h-[440px] pr-1">
        {filteredDecisions.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#8B96A7]">
            No decisions logged for this filter category yet.
          </div>
        ) : (
          filteredDecisions.map((dec) => {
            let badgeBg = 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30';
            let icon = Sparkles;

            if (dec.type === 'fefo_selection') {
              badgeBg = 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
              icon = ShieldCheck;
            } else if (dec.type === 'priority_boost') {
              badgeBg = 'bg-rose-500/10 text-rose-300 border-rose-500/30';
              icon = Zap;
            } else if (dec.type === 'stock_quarantine' || dec.type === 'recall_lockout') {
              badgeBg = 'bg-purple-500/10 text-purple-300 border-purple-500/30';
              icon = RotateCcw;
            } else if (dec.type === 'route_optimization' || dec.type === 'alternative_reroute') {
              badgeBg = 'bg-blue-500/10 text-blue-300 border-blue-500/30';
              icon = MapPin;
            } else if (dec.type === 'reorder_triggered') {
              badgeBg = 'bg-amber-500/10 text-amber-300 border-amber-500/30';
              icon = TrendingUp;
            }

            const IconComponent = icon;

            return (
              <div
                key={dec.id}
                id={`decision-card-${dec.id}`}
                onClick={() => handleDecisionClick(dec)}
                className="p-3.5 rounded-lg bg-[#11161D] border border-[#252D38] hover:border-cyan-500/40 cursor-pointer transition-all duration-150 group"
              >
                {/* Top Row: Title, Badge, Timestamp */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center space-x-2">
                    <div className={`p-1 rounded border ${badgeBg}`}>
                      <IconComponent className="w-3 h-3" />
                    </div>
                    <span className="text-xs font-bold text-[#F5F7FA] font-mono tracking-tight group-hover:text-cyan-300 transition-colors">
                      {dec.title}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${badgeBg}`}>
                      {dec.badge}
                    </span>
                    <span className="text-[10px] text-[#8B96A7] font-mono">{dec.timestamp}</span>
                  </div>
                </div>

                {/* WHAT */}
                <div className="text-xs font-semibold text-[#F5F7FA] pl-6 mb-1">
                  {dec.what}
                </div>

                {/* WHY & IMPACT */}
                <div className="pl-6 space-y-1.5 text-xs text-[#8B96A7]">
                  <div className="flex items-start space-x-1.5">
                    <span className="text-cyan-400 font-semibold text-[11px] shrink-0">Why:</span>
                    <span className="leading-snug">{dec.why}</span>
                  </div>

                  {dec.impact && (
                    <div className="inline-flex items-center space-x-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      <span>✓ Impact:</span>
                      <span className="font-semibold">{dec.impact}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
