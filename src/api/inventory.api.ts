import { apiClient, ApiResponse } from './client';

export const getInventory = async (): Promise<ApiResponse<{ totalSKUs: number; medicines: any[]; bins: any[] }>> => {
  return apiClient<{ totalSKUs: number; medicines: any[]; bins: any[] }>('/inventory');
};

export const getInventoryBySku = async (sku: string): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/inventory/${sku}`);
};

export const quarantineBatch = async (
  batchNumber: string,
  reason: string = 'Quality inspection'
): Promise<ApiResponse<any>> => {
  return apiClient<any>('/inventory/quarantine', {
    method: 'POST',
    body: JSON.stringify({ batchNumber, reason })
  });
};

export const releaseBatch = async (batchNumber: string): Promise<ApiResponse<any>> => {
  return apiClient<any>('/inventory/release', {
    method: 'POST',
    body: JSON.stringify({ batchNumber })
  });
};

export const reorderStock = async (sku: string, quantity: number): Promise<ApiResponse<any>> => {
  return apiClient<any>('/inventory/reorder', {
    method: 'POST',
    body: JSON.stringify({ sku, quantity })
  });
};

export const updateTemperature = async (bin: string, temperature: number): Promise<ApiResponse<any>> => {
  return apiClient<any>('/inventory/temperature', {
    method: 'POST',
    body: JSON.stringify({ bin, temperature })
  });
};
