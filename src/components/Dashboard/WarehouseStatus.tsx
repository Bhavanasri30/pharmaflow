import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { Warehouse, PackageCheck, AlertOctagon, CheckCircle2, Clock, Users, ArrowUpRight } from 'lucide-react';

export const WarehouseStatus: React.FC = () => {
  const { aisles, packingStations, setActiveTab, triggerDemoResolvePackingDelay } = useWarehouse();

  return (
    <section className="bg-[#151B23] border border-[#252D38] rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2.5">
          <Warehouse className="w-5 h-5 text-cyan-400" />
          <h2 className="text-base font-bold text-[#F5F7FA] tracking-tight">WAREHOUSE STATUS</h2>
        </div>
        <span className="text-xs text-[#8B96A7]">Aisles & Packing Stations Live Telemetry</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Aisles Section */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#8B96A7] flex items-center justify-between">
            <span>Storage Aisles</span>
            <span>Congestion Level</span>
          </div>

          <div className="space-y-2">
            {aisles.map((aisle) => {
              let statusBadge = (
                <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  <span>Optimal</span>
                </span>
              );

              if (aisle.status === 'congested') {
                statusBadge = (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                    <span>Congested ({aisle.congestionLevel}%)</span>
                  </span>
                );
              } else if (aisle.status === 'delayed') {
                statusBadge = (
                  <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse"></span>
                    <span>Delayed</span>
                  </span>
                );
              }

              return (
                <div
                  key={aisle.id}
                  id={`aisle-status-${aisle.id}`}
                  onClick={() => setActiveTab('inventory')}
                  className="p-3 rounded-lg bg-[#11161D] border border-[#252D38] hover:border-[#3B4656] cursor-pointer transition-colors flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold font-mono text-[#F5F7FA]">{aisle.name}</span>
                      <span className="text-[11px] text-[#8B96A7]">({aisle.zone})</span>
                    </div>
                    <div className="text-[11px] text-[#8B96A7] mt-0.5 flex items-center space-x-2">
                      <span className="flex items-center space-x-1">
                        <Users className="w-3 h-3 text-cyan-400" />
                        <span>{aisle.activePickers} Pickers active</span>
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    {statusBadge}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Packing Stations Section */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#8B96A7] flex items-center justify-between">
            <span>Packing Stations</span>
            <span>Throughput & Delays</span>
          </div>

          <div className="space-y-2">
            {packingStations.map((station) => {
              const isDelayed = station.status === 'delayed';

              return (
                <div
                  key={station.id}
                  id={`packing-station-${station.id}`}
                  className={`p-3 rounded-lg border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    isDelayed
                      ? 'bg-rose-500/5 border-rose-500/30'
                      : 'bg-[#11161D] border-[#252D38]'
                  }`}
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-[#F5F7FA]">{station.name}</span>
                      <span className="text-[11px] text-[#8B96A7]">({station.operator})</span>
                    </div>

                    <div className="text-[11px] text-[#8B96A7] mt-0.5 flex items-center space-x-3">
                      <span>Queue: <strong className="text-[#F5F7FA] font-mono">{station.queueCount} orders</strong></span>
                      <span>Throughput: <strong className="text-emerald-400 font-mono">{station.throughputPerHour}/hr</strong></span>
                    </div>

                    {station.reason && (
                      <p className="text-[11px] text-rose-300 mt-1">
                        ⚠️ {station.reason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                    {isDelayed ? (
                      <button
                        onClick={triggerDemoResolvePackingDelay}
                        className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center space-x-1"
                      >
                        <span>🔴 {station.delayMinutes}m delay (Resolve)</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Operational</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
