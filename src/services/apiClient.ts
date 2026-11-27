import axios from 'axios';

// In-memory Bearer token reference (never persisted to localStorage or sessionStorage)
let inMemoryBearerToken: string | null = null;

export function setApiBearerToken(token: string | null) {
  inMemoryBearerToken = token;
}

export function getApiBearerToken(): string | null {
  return inMemoryBearerToken;
}

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 20000,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryBearerToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${inMemoryBearerToken}`;
  }
  return config;
});

export function extractApiError(error: unknown, fallback = 'Request failed. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: string; conflicts?: string[] } | undefined;
    if (data?.conflicts && data.conflicts.length > 0) {
      return data.conflicts.join(' ');
    }
    if (data?.error) {
      return data.error;
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
