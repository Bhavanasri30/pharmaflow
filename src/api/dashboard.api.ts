import { apiClient, ApiResponse } from './client';

export interface DashboardData {
  kpis: {
    activeOrders: number;
    fulfilledToday: number;
    stockAlerts: number;
    activePickers: number;
    criticalStockouts: number;
  };
  attentionItems: any[];
  recentDecisions: any[];
  warehouseZones: any[];
  packingStations: any[];
  alerts: any[];
}

export const getDashboardOverview = async (): Promise<ApiResponse<DashboardData>> => {
  return apiClient<DashboardData>('/dashboard');
};
