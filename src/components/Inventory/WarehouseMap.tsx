import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { WarehouseBin } from '../../types';
import { Map, Layers, Info, Filter, Thermometer } from 'lucide-react';

export const WarehouseMap: React.FC = () => {
  const { bins, setActiveBinModal } = useWarehouse();
  const [selectedAisle, setSelectedAisle] = useState<string>('ALL');

  const aisles: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

  const filteredBins = selectedAisle === 'ALL' ? bins : bins.filter((b) => b.aisle === selectedAisle);

  return (
    <div className="bg-[#151B23] border border-[#252D38] rounded-xl p-4 sm:p-5 space-y-4">
      {/* Map Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#252D38]">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Map className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F5F7FA] tracking-tight">2D WAREHOUSE BIN MAP</h3>
            <p className="text-xs text-[#8B96A7]">Click any bin to view real-time SKU occupancy, temperature and batch status</p>
          </div>
        </div>

        {/* Filter by Aisle */}
        <div className="flex items-center space-x-1">
          {['ALL', 'A', 'B', 'C', 'D'].map((aisleCode) => (
            <button
              key={aisleCode}
              onClick={() => setSelectedAisle(aisleCode)}
              className={`px-3 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                selectedAisle === aisleCode
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'bg-[#11161D] text-[#8B96A7] hover:text-[#F5F7FA] border border-[#252D38]'
              }`}
            >
              {aisleCode === 'ALL' ? 'All Aisles' : `Aisle ${aisleCode}`}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#8B96A7] bg-[#0B0F14] p-2.5 rounded-lg border border-[#252D38]">
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500"></span>
          <span>Healthy Stock</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-amber-500/30 border border-amber-500"></span>
          <span>Warning / Expiring</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-rose-500/30 border border-rose-500"></span>
          <span>Critical / Stockout</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded bg-purple-500/30 border border-purple-500"></span>
          <span>Quarantine Lock</span>
        </div>
        <div className="ml-auto text-[10px] text-cyan-400 font-mono hidden sm:block">
          ● REAL-TIME TELEMETRY
        </div>
      </div>

      {/* Warehouse Grid Visualization */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {aisles
          .filter((a) => selectedAisle === 'ALL' || selectedAisle === a)
          .map((aisleLetter) => {
            const aisleBins = bins.filter((b) => b.aisle === aisleLetter);
            let aisleZone = 'Fast Pick Ambient';
            if (aisleLetter === 'B') aisleZone = 'Cold Vault (2-8°C)';
            if (aisleLetter === 'C') aisleZone = 'Secure Controlled';
            if (aisleLetter === 'D') aisleZone = 'Bulk Fluid Infusions';

            return (
              <div
                key={aisleLetter}
                className="bg-[#11161D] border border-[#252D38] rounded-xl p-3.5 space-y-3"
              >
                {/* Aisle Banner */}
                <div className="flex items-center justify-between pb-2 border-b border-[#252D38]">
                  <div>
                    <span className="font-mono font-bold text-sm text-[#F5F7FA]">AISLE {aisleLetter}</span>
                    <div className="text-[10px] text-[#8B96A7]">{aisleZone}</div>
                  </div>
                  {aisleLetter === 'B' && (
                    <span className="inline-flex items-center space-x-1 text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                      <Thermometer className="w-3 h-3 text-cyan-400" />
                      <span>4.2°C</span>
                    </span>
                  )}
                </div>

                {/* Bins Rack */}
                <div className="grid grid-cols-2 gap-2">
                  {aisleBins.map((bin) => {
                    let binStyle = 'bg-[#151B23] border-[#252D38] text-[#F5F7FA] hover:border-cyan-500';

                    if (bin.status === 'healthy') {
                      binStyle = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:border-emerald-400';
                    } else if (bin.status === 'warning') {
                      binStyle = 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:border-amber-400';
                    } else if (bin.status === 'critical') {
                      binStyle = 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:border-rose-400';
                    } else if (bin.status === 'quarantined') {
                      binStyle = 'bg-purple-500/10 border-purple-500/30 text-purple-300 hover:border-purple-400';
                    }

                    return (
                      <button
                        key={bin.id}
                        id={`bin-cell-${bin.binCode}`}
                        onClick={() => setActiveBinModal(bin)}
                        className={`p-2.5 rounded-lg border text-left transition-all duration-150 relative group ${binStyle}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-xs">{bin.binCode}</span>
                          <span className="text-[10px] font-mono text-[#8B96A7]">
                            {bin.currentStock}/{bin.maxCapacity}
                          </span>
                        </div>

                        <div className="text-[11px] font-medium truncate mt-1 text-[#F5F7FA]">
                          {bin.medicineName || 'Available'}
                        </div>

                        {bin.activePickCount > 0 && (
                          <div className="mt-1.5 flex items-center space-x-1 text-[9px] font-mono text-cyan-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
                            <span>ACTIVE PICK</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};
