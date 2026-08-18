import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Brain,
  Zap,
  Users,
  Building2,
  Layers,
  Sparkles
} from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const { analytics, triggerDemoResolvePackingDelay } = useWarehouse();

  const customTooltipStyle = {
    backgroundColor: '#151B23',
    borderColor: '#252D38',
    borderRadius: '8px',
    color: '#F5F7FA',
    fontSize: '12px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
  };

  return (
    <div className="space-y-6">
      {/* Top 4 Operational Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="flex items-center justify-between text-[#8B96A7] text-xs font-semibold mb-1">
            <span>Fulfillment Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-400">
            {analytics.fulfillmentRate}%
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">+1.8% above industry benchmark</div>
        </div>

        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="flex items-center justify-between text-[#8B96A7] text-xs font-semibold mb-1">
            <span>Avg Pick Time</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-cyan-300">
            {analytics.avgPickTimeMin} <span className="text-sm font-normal text-white">min</span>
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">-1.4 min after dynamic routing</div>
        </div>

        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="flex items-center justify-between text-[#8B96A7] text-xs font-semibold mb-1">
            <span>SLA Compliance</span>
            <TrendingUp className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#F5F7FA]">
            {analytics.slaSuccessRate}%
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">98.5% on Critical ICU orders</div>
        </div>

        <div className="p-4 rounded-xl bg-[#151B23] border border-[#252D38] text-left">
          <div className="flex items-center justify-between text-[#8B96A7] text-xs font-semibold mb-1">
            <span>Stockout Rate</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold font-mono text-amber-400">
            {analytics.stockoutRate}%
          </div>
          <div className="text-[11px] text-[#8B96A7] mt-1">Near-zero due to safety stock POs</div>
        </div>
      </div>

      {/* 🧠 WHAT'S CAUSING DELAYS? (Bottleneck Panel) */}
      <div className="p-5 rounded-xl bg-gradient-to-r from-rose-950/20 via-[#151B23] to-[#151B23] border border-rose-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F5F7FA] tracking-tight">
                WHAT'S CAUSING DELAYS? (ACTIONABLE BOTTLENECK AUDIT)
              </h3>
              <p className="text-xs text-[#8B96A7]">Autonomous root-cause detection & mitigation suggestions</p>
            </div>
          </div>

          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
            3 Active Constraints
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {analytics.bottlenecks.map((bot, index) => (
            <div
              key={bot.id}
              className="p-3.5 rounded-lg bg-[#11161D] border border-[#252D38] space-y-2 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-white font-mono">{bot.location}</span>
                  <span className="text-[10px] font-mono text-rose-400 font-semibold">{bot.delayImpact}</span>
                </div>
                <p className="text-xs text-[#8B96A7] mt-1 leading-snug">{bot.issue}</p>
              </div>

              <div className="pt-2 border-t border-[#252D38] text-[11px] text-cyan-300">
                <span className="font-semibold text-cyan-400">Mitigation: </span>
                <span>{bot.recommendation}</span>
              </div>
            </div>
          ))}
        </div>

        {/* PharmaFlow Insight summary */}
        <div className="p-3.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-start space-x-3 text-xs">
          <Brain className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="text-[#F5F7FA]">
            <strong className="text-cyan-300">PharmaFlow Autonomous Insight: </strong>
            Primary warehouse throughput latency is concentrated at Packing Station 2 cold chain pack reloads. Re-routing non-chilled ambient hospital orders to Station 3 recovers 82% of lost throughput immediately.
          </div>
        </div>
      </div>

      {/* Operational Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart 1: Hourly Order Fulfillment vs Target */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#151B23] border border-[#252D38] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B96A7]">
              Hourly Fulfillment vs Target
            </span>
            <span className="text-[10px] font-mono text-cyan-400">UNITS / HOUR</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.hourlyFulfillment}>
                <defs>
                  <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#252D38" vertical={false} />
                <XAxis dataKey="time" stroke="#8B96A7" fontSize={11} />
                <YAxis stroke="#8B96A7" fontSize={11} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Area type="monotone" dataKey="actual" stroke="#06B6D4" strokeWidth={2} fillOpacity={1} fill="url(#colorActual)" name="Actual Picked" />
                <Line type="monotone" dataKey="target" stroke="#10B981" strokeDasharray="4 4" strokeWidth={2} dot={false} name="Target" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Picker Efficiency & Speed */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#151B23] border border-[#252D38] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B96A7]">
              Picker Speed (Picks / Hour)
            </span>
            <span className="text-[10px] font-mono text-emerald-400">BENCHMARK: 50/HR</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.pickerEfficiency}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252D38" vertical={false} />
                <XAxis dataKey="picker" stroke="#8B96A7" fontSize={10} tickFormatter={(val) => val.split(' ')[0]} />
                <YAxis stroke="#8B96A7" fontSize={11} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Bar dataKey="picksPerHour" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Picks / Hour" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: On-Time SLA Delivery by Facility Tier */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#151B23] border border-[#252D38] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B96A7]">
              On-Time SLA Rate by Facility Tier
            </span>
            <span className="text-[10px] font-mono text-cyan-400">TARGET: 95%</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.slaByFacility} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#252D38" horizontal={false} />
                <XAxis type="number" domain={[80, 100]} stroke="#8B96A7" fontSize={11} />
                <YAxis dataKey="facility" type="category" stroke="#8B96A7" fontSize={10} width={110} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Bar dataKey="onTimeRate" fill="#10B981" radius={[0, 4, 4, 0]} name="On-Time %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Near-Expiry Stock Saved vs Stockouts */}
        <div className="p-4 sm:p-5 rounded-xl bg-[#151B23] border border-[#252D38] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8B96A7]">
              FEFO Near-Expiry Stock Saved (7 Days)
            </span>
            <span className="text-[10px] font-mono text-emerald-400">WASTE ELIMINATION</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.stockoutTrend}>
                <defs>
                  <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#252D38" vertical={false} />
                <XAxis dataKey="day" stroke="#8B96A7" fontSize={11} />
                <YAxis stroke="#8B96A7" fontSize={11} />
                <Tooltip contentStyle={customTooltipStyle} />
                <Area type="monotone" dataKey="nearExpirySaved" stroke="#10B981" strokeWidth={2} fill="url(#colorSaved)" name="Units Dispensed Before Expiry" />
                <Line type="monotone" dataKey="stockouts" stroke="#EF4444" strokeWidth={2} name="Stockouts Avoided" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
