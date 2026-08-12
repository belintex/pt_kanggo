import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';

const REFRESH_TOKEN_KEY = 'tm_refresh_token';

export type ApiError = {
  success: false;
  error: string;
  code: string;
  details?: {
    issues?: Array<{ field: string; message: string }>;
  };
  request_id?: string;
  status: number;
};

type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: unknown;
  message?: string;
};

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let onAuthFailureCallback: (() => void) | null = null;

const authEndpoints = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh'];

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token: string | null) {
  if (token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

export function clearTokens() {
  setAccessToken(null);
  setRefreshToken(null);
}

export function onAuthFailure(callback: () => void) {
  onAuthFailureCallback = callback;
}

function isAuthEndpoint(url?: string) {
  if (!url) return false;
  return authEndpoints.some((endpoint) => url.includes(endpoint));
}

/**
 * Rotating refresh tokens must never run concurrently with the same token
 * (reuse detection revokes the whole family). Share one in-flight promise
 * across bootstrap + 401 interceptors, including React StrictMode remounts.
 */
export async function refreshSession(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await axios.post<ApiSuccess<{ access_token: string; refresh_token: string }>>(
          `${import.meta.env.VITE_API_URL || ''}/api/auth/refresh`,
          { refresh_token: refreshToken },
          { headers: { 'Content-Type': 'application/json' } },
        );

        const data = response.data.data;
        setAccessToken(data.access_token);
        setRefreshToken(data.refresh_token);
        return data.access_token;
      } catch {
        clearTokens();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export function parseApiError(error: unknown): ApiError {
  if (
    error &&
    typeof error === 'object' &&
    'success' in error &&
    (error as ApiError).success === false
  ) {
    return error as ApiError;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiError>;
    const data = axiosError.response?.data;
    if (data && data.success === false) {
      return {
        ...data,
        status: axiosError.response?.status ?? 500,
      };
    }
    return {
      success: false,
      error: axiosError.message || 'Terjadi kesalahan',
      code: 'NETWORK_ERROR',
      status: axiosError.response?.status ?? 500,
    };
  }

  return {
    success: false,
    error: 'Terjadi kesalahan tidak terduga',
    code: 'UNKNOWN_ERROR',
    status: 500,
  };
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const status = error.response?.status;

    if (status !== 401 || !originalRequest || originalRequest._retry || isAuthEndpoint(originalRequest.url)) {
      return Promise.reject(parseApiError(error));
    }

    const newToken = await refreshSession();
    if (!newToken) {
      clearTokens();
      onAuthFailureCallback?.();
      return Promise.reject(parseApiError(error));
    }

    originalRequest._retry = true;
    originalRequest.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(originalRequest);
  },
);

export async function apiPost<T>(url: string, body?: unknown) {
  try {
    const response = await apiClient.post<ApiSuccess<T>>(url, body);
    return response.data;
  } catch (error) {
    throw parseApiError(error);
  }
}

export async function apiGet<T>(url: string, params?: Record<string, unknown>) {
  try {
    const response = await apiClient.get<ApiSuccess<T>>(url, { params });
    return response.data;
  } catch (error) {
    throw parseApiError(error);
  }
}

export async function apiPut<T>(url: string, body?: unknown) {
  const response = await apiClient.put<ApiSuccess<T>>(url, body);
  return response.data;
}

export async function apiPatch<T>(url: string, body?: unknown) {
  const response = await apiClient.patch<ApiSuccess<T>>(url, body);
  return response.data;
}

export async function apiDelete<T>(url: string) {
  const response = await apiClient.delete<ApiSuccess<T>>(url);
  return response.data;
}
