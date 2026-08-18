import { apiClient, ApiResponse } from './client';

export const triggerEmergencyOrder = async (): Promise<ApiResponse<any>> => {
  return apiClient<any>('/simulation/emergency-order', {
    method: 'POST'
  });
};

export const triggerItemMissing = async (): Promise<ApiResponse<any>> => {
  return apiClient<any>('/simulation/item-missing', {
    method: 'POST'
  });
};

export const triggerItemDamaged = async (): Promise<ApiResponse<any>> => {
  return apiClient<any>('/simulation/item-damaged', {
    method: 'POST'
  });
};

export const triggerPackingDelay = async (): Promise<ApiResponse<any>> => {
  return apiClient<any>('/simulation/packing-delay', {
    method: 'POST'
  });
};

export const triggerLowStock = async (): Promise<ApiResponse<any>> => {
  return apiClient<any>('/simulation/low-stock', {
    method: 'POST'
  });
};

export const triggerBatchRecall = async (batchNumber?: string): Promise<ApiResponse<any>> => {
  return apiClient<any>('/simulation/batch-recall', {
    method: 'POST',
    body: JSON.stringify({ batchNumber: batchNumber || 'BAT-2024-089' })
  });
};
