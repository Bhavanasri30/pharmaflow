import React from 'react';
import { useWarehouse } from '../../context/WarehouseContext';
import {
  LayoutDashboard,
  Boxes,
  ClipboardList,
  Smartphone,
  BarChart3
} from 'lucide-react';
import { TabType } from '../../types';

interface TabItem {
  id: TabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  alertCount?: number;
}

export const MobileNav: React.FC = () => {
  const { activeTab, setActiveTab, alerts, orders } = useWarehouse();
  const unresolvedAlerts = alerts.filter((a) => !a.resolved);

  const tabs: TabItem[] = [
    { id: 'dashboard', label: 'Command', icon: LayoutDashboard, alertCount: unresolvedAlerts.length },
    { id: 'orders', label: 'Orders', icon: ClipboardList, alertCount: orders.filter(o => o.priority === 'critical').length },
    { id: 'inventory', label: 'Inventory', icon: Boxes, alertCount: 0 },
    { id: 'picker', label: 'Picker', icon: Smartphone, alertCount: 0 },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, alertCount: 0 },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#11161D] border-t border-[#252D38] flex items-center justify-around px-2 z-40">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            id={`mobile-nav-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-lg text-[10px] font-medium transition-colors relative ${
              isActive ? 'text-cyan-400 font-semibold' : 'text-[#8B96A7]'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5 mb-0.5" />
              {tab.alertCount && tab.alertCount > 0 ? (
                <span className="absolute -top-1 -right-2 w-3.5 h-3.5 bg-rose-500 text-white rounded-full text-[8px] flex items-center justify-center font-bold">
                  {tab.alertCount}
                </span>
              ) : null}
            </div>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
