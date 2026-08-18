import React from 'react';
import { useWarehouse } from '../context/WarehouseContext';
import { OrderTable } from '../components/Orders/OrderTable';
import { OrderDrawer } from '../components/Orders/OrderDrawer';
import { ClipboardList, PlusCircle, AlertCircle, CheckCircle2 } from 'lucide-react';

export const Orders: React.FC = () => {
  const { orders, activeOrderDrawer, setActiveOrderDrawer, triggerDemoEmergencyOrder } = useWarehouse();

  const criticalCount = orders.filter((o) => o.priority === 'critical').length;
  const inPickingCount = orders.filter((o) => o.status === 'picking').length;
  const pendingReviewCount = orders.filter((o) => o.status === 'pending_review').length;

  return (
    <div className="space-y-5 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-black text-[#F5F7FA] tracking-tight font-mono">
              ORDER <span className="text-cyan-400">MANAGEMENT</span>
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 font-mono border border-cyan-500/30 font-bold">
              {orders.length} Total
            </span>
          </div>
          <p className="text-xs text-[#8B96A7] mt-0.5">
            Automated priority scoring, FEFO batch allocation, and hospital SLA enforcement.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={triggerDemoEmergencyOrder}
            className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-bold font-mono flex items-center space-x-1.5 transition-colors"
          >
            <span>+ Simulate Incoming ICU Order</span>
          </button>
        </div>
      </div>

      {/* Quick Summary Pill Bar */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-lg bg-[#151B23] border border-[#252D38] flex items-center justify-between">
          <span className="text-xs text-[#8B96A7]">Critical Emergency Orders</span>
          <span className="text-sm font-bold font-mono text-rose-400">{criticalCount}</span>
        </div>
        <div className="p-3 rounded-lg bg-[#151B23] border border-[#252D38] flex items-center justify-between">
          <span className="text-xs text-[#8B96A7]">Active in Picking Waves</span>
          <span className="text-sm font-bold font-mono text-blue-400">{inPickingCount}</span>
        </div>
        <div className="p-3 rounded-lg bg-[#151B23] border border-[#252D38] flex items-center justify-between">
          <span className="text-xs text-[#8B96A7]">Pending Stock Review</span>
          <span className="text-sm font-bold font-mono text-amber-400">{pendingReviewCount}</span>
        </div>
      </div>

      {/* Main Order Table */}
      <OrderTable />

      {/* Slide-out Order Drawer */}
      <OrderDrawer
        order={activeOrderDrawer}
        onClose={() => setActiveOrderDrawer(null)}
      />
    </div>
  );
};
