import { apiClient, ApiResponse } from './client';

export const getPickerTasks = async (status: string = 'ASSIGNED'): Promise<ApiResponse<any[]>> => {
  return apiClient<any[]>(`/picker/tasks?status=${status}`);
};

export const getPickerTaskById = async (taskId: string): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/picker/tasks/${taskId}`);
};

export const confirmPick = async (taskId: string, itemId: string): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/picker/tasks/${taskId}/pick`, {
    method: 'POST',
    body: JSON.stringify({ itemId })
  });
};

export const reportMissing = async (taskId: string, itemId: string): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/picker/tasks/${taskId}/missing`, {
    method: 'POST',
    body: JSON.stringify({ itemId })
  });
};

export const reportDamaged = async (taskId: string, itemId: string): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/picker/tasks/${taskId}/damaged`, {
    method: 'POST',
    body: JSON.stringify({ itemId })
  });
};
