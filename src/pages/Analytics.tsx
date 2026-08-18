import React from 'react';
import { AnalyticsView } from '../components/Analytics/AnalyticsView';
import { BarChart3, TrendingUp, Sparkles, ShieldCheck } from 'lucide-react';

export const Analytics: React.FC = () => {
  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#F5F7FA] tracking-tight font-mono">
            OPERATIONAL <span className="text-cyan-400">ANALYTICS</span>
          </h1>
          <p className="text-xs text-[#8B96A7] mt-0.5">
            Real-time warehouse throughput, SLA compliance metrics, and automated bottleneck mitigation insights.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-lg bg-[#151B23] border border-[#252D38] text-emerald-300 flex items-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>SLA Compliance: <strong>94.8%</strong></span>
          </span>
        </div>
      </div>

      {/* Analytics Main View */}
      <AnalyticsView />
    </div>
  );
};
