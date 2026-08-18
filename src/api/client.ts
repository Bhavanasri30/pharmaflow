/**
 * Centralized API client for PharmaFlow Frontend
 */

const getApiBaseUrl = (): string => {
  if (import.meta.env.VITE_API_URL && !import.meta.env.VITE_API_URL.includes('localhost:5000')) {
    return import.meta.env.VITE_API_URL.replace(/\/$/, '');
  }
  return '/api';
};

export const API_BASE_URL = getApiBaseUrl();

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
  errors?: string[];
}

export async function apiClient<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {})
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json().catch(() => ({
      success: response.ok,
      message: response.statusText,
      data: null
    }));

    if (!response.ok) {
      throw new Error(data.message || `API error (${response.status}): ${response.statusText}`);
    }

    return data;
  } catch (error: any) {
    console.error(`[API Client Error] ${endpoint}:`, error);
    throw error;
  }
}
