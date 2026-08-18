import React, { useState } from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import { Order, PriorityLevel } from '../../types';
import {
  Search,
  Filter,
  Clock,
  Building2,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Zap,
  ArrowUpDown
} from 'lucide-react';

export const OrderTable: React.FC = () => {
  const { orders, setActiveOrderDrawer } = useWarehouse();
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.items.some((i) => i.medicineName.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && order.status !== 'dispatched') ||
      order.status === statusFilter;

    return matchesSearch && matchesPriority && matchesStatus;
  });

  return (
    <div className="space-y-4">
      {/* Top Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#151B23] p-3.5 rounded-xl border border-[#252D38]">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8B96A7] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search order #, hospital, medicine name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-[#0B0F14] border border-[#252D38] rounded-lg text-xs text-[#F5F7FA] placeholder-[#8B96A7] focus:border-cyan-500 outline-none"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center space-x-2">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-[#0B0F14] border border-[#252D38] text-xs text-[#F5F7FA] rounded-lg px-3 py-2 outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="critical">🔴 Critical</option>
            <option value="high">🟠 High</option>
            <option value="normal">🟢 Normal</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#0B0F14] border border-[#252D38] text-xs text-[#F5F7FA] rounded-lg px-3 py-2 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="allocated">Allocated</option>
            <option value="picking">In Picking</option>
            <option value="packing">Packing</option>
            <option value="pending_review">Pending Review</option>
          </select>
        </div>
      </div>

      {/* Table for Desktop & Cards for Mobile */}
      <div className="bg-[#151B23] border border-[#252D38] rounded-xl overflow-hidden shadow-sm">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#11161D] border-b border-[#252D38] text-[#8B96A7] uppercase font-mono text-[10px] tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Order & Created</th>
                <th className="py-3.5 px-4">Customer / Facility</th>
                <th className="py-3.5 px-4">Medicines & Qty</th>
                <th className="py-3.5 px-4">Priority Score</th>
                <th className="py-3.5 px-4">SLA Window</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252D38]">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#8B96A7]">
                    No orders match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isCritical = order.priority === 'critical';
                  const isHigh = order.priority === 'high';

                  let statusBadge = (
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-800 text-slate-300 border border-slate-700">
                      {order.status.replace('_', ' ')}
                    </span>
                  );

                  if (order.status === 'allocated') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                        Allocated (FEFO)
                      </span>
                    );
                  } else if (order.status === 'picking') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-blue-500/10 text-blue-300 border border-blue-500/30 animate-pulse">
                        In Picking Wave
                      </span>
                    );
                  } else if (order.status === 'packing') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                        Packing
                      </span>
                    );
                  } else if (order.status === 'pending_review') {
                    statusBadge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-300 border border-amber-500/30">
                        Needs Review
                      </span>
                    );
                  }

                  return (
                    <tr
                      key={order.id}
                      id={`order-row-${order.id}`}
                      onClick={() => setActiveOrderDrawer(order)}
                      className={`hover:bg-[#11161D]/80 cursor-pointer transition-colors ${
                        isCritical ? 'bg-rose-500/5' : ''
                      }`}
                    >
                      {/* Order */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-[#F5F7FA]">{order.orderNumber}</div>
                        <div className="text-[11px] text-[#8B96A7]">{order.createdAt}</div>
                      </td>

                      {/* Customer */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#F5F7FA] flex items-center space-x-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#8B96A7]" />
                          <span>{order.customer.name}</span>
                        </div>
                        <div className="text-[11px] text-[#8B96A7]">{order.customer.type}</div>
                      </td>

                      {/* Medicines */}
                      <td className="py-3.5 px-4">
                        {order.items.map((item) => (
                          <div key={item.id} className="text-xs">
                            <span className="font-medium text-[#F5F7FA]">{item.medicineName}</span>
                            <span className="text-[#8B96A7] font-mono ml-1.5 font-bold">
                              ({item.requestedQty} {item.unit})
                            </span>
                          </div>
                        ))}
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isCritical ? 'bg-rose-500 animate-ping' : isHigh ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          ></span>
                          <span
                            className={`font-mono font-bold uppercase text-[11px] ${
                              isCritical ? 'text-rose-400' : isHigh ? 'text-amber-400' : 'text-emerald-400'
                            }`}
                          >
                            {order.priority} ({order.priorityScore})
                          </span>
                        </div>
                      </td>

                      {/* SLA */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1 font-mono text-xs">
                          <Clock className={`w-3.5 h-3.5 ${order.slaMinutesRemaining < 30 ? 'text-rose-400' : 'text-[#8B96A7]'}`} />
                          <span className={order.slaMinutesRemaining < 30 ? 'text-rose-400 font-bold' : 'text-[#F5F7FA]'}>
                            {order.slaMinutesRemaining} min
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {statusBadge}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveOrderDrawer(order);
                          }}
                          className="px-2.5 py-1 rounded bg-[#0B0F14] hover:bg-[#252D38] border border-[#252D38] text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors inline-flex items-center space-x-1"
                        >
                          <span>Review</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View */}
        <div className="md:hidden divide-y divide-[#252D38]">
          {filteredOrders.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#8B96A7]">No orders found.</div>
          ) : (
            filteredOrders.map((order) => {
              const isCritical = order.priority === 'critical';
              return (
                <div
                  key={order.id}
                  onClick={() => setActiveOrderDrawer(order)}
                  className={`p-4 space-y-2.5 cursor-pointer ${isCritical ? 'bg-rose-500/5' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-sm text-[#F5F7FA]">{order.orderNumber}</span>
                      <span
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isCritical
                            ? 'bg-rose-500/20 text-rose-300'
                            : order.priority === 'high'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {order.priority.toUpperCase()} ({order.priorityScore})
                      </span>
                    </div>
                    <div className="text-xs font-mono text-[#8B96A7] flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-amber-400" />
                      <span>{order.slaMinutesRemaining}m left</span>
                    </div>
                  </div>

                  <div className="text-xs font-semibold text-[#F5F7FA]">{order.customer.name}</div>

                  <div className="text-xs text-[#8B96A7]">
                    {order.items.map((i) => `${i.medicineName} (${i.requestedQty} ${i.unit})`).join(', ')}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-cyan-300 uppercase">
                      Status: {order.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-cyan-400 font-semibold flex items-center space-x-1">
                      <span>Review Details</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
