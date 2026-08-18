import { apiClient, ApiResponse } from './client';

export const getAnalytics = async (): Promise<ApiResponse<any>> => {
  return apiClient<any>('/analytics');
};
