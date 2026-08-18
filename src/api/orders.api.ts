import { apiClient, ApiResponse } from './client';

export interface OrderQuery {
  status?: string;
  priority?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const getOrders = async (params: OrderQuery = {}): Promise<ApiResponse<{ orders: any[]; total: number }>> => {
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.priority) query.set('priority', params.priority);
  if (params.search) query.set('search', params.search);
  if (params.page) query.set('page', params.page.toString());
  if (params.limit) query.set('limit', params.limit.toString());

  const qs = query.toString();
  return apiClient<{ orders: any[]; total: number }>(`/orders${qs ? `?${qs}` : ''}`);
};

export const getOrderById = async (orderId: string): Promise<ApiResponse<{ order: any; pickerTask: any }>> => {
  return apiClient<{ order: any; pickerTask: any }>(`/orders/${orderId}`);
};

export const createOrder = async (orderData: any): Promise<ApiResponse<{ order: any; pickerTask: any }>> => {
  return apiClient<{ order: any; pickerTask: any }>('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData)
  });
};

export const overrideOrderAllocation = async (
  orderId: string,
  batchNumber: string,
  notes?: string
): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/orders/${orderId}/override`, {
    method: 'POST',
    body: JSON.stringify({ batchNumber, notes })
  });
};

export const dispatchOrder = async (orderId: string): Promise<ApiResponse<any>> => {
  return apiClient<any>(`/orders/${orderId}/dispatch`, {
    method: 'POST'
  });
};
