/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WarehouseProvider, useWarehouse } from './context/WarehouseContext';
import { Header } from './components/Layout/Header';
import { Sidebar } from './components/Layout/Sidebar';
import { MobileNav } from './components/Layout/MobileNav';
import { ToastContainer } from './components/Common/ToastContainer';
import { Dashboard } from './pages/Dashboard';
import { Orders } from './pages/Orders';
import { Inventory } from './pages/Inventory';
import { Picker } from './pages/Picker';
import { Analytics } from './pages/Analytics';

const AppContent: React.FC = () => {
  const { activeTab } = useWarehouse();

  return (
    <div className="min-h-screen bg-[#0B0F14] text-[#F5F7FA] flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Header */}
      <Header />

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <Sidebar />

        {/* Content View Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'orders' && <Orders />}
            {activeTab === 'inventory' && <Inventory />}
            {activeTab === 'picker' && <Picker />}
            {activeTab === 'analytics' && <Analytics />}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Global Sound & Action Toast Notifications */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <WarehouseProvider>
      <AppContent />
    </WarehouseProvider>
  );
}
