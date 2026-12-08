import axios from 'axios';

export const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const TOKEN_STORAGE_KEY = 'swiftparcel_token';
export const USER_STORAGE_KEY = 'swiftparcel_user';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let onUnauthorizedCallback = null;

export function registerUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthCredentialEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthCredentialEndpoint && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(error);
  }
);

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },
};

export const hubService = {
  async getHubs() {
    const { data } = await api.get('/hubs');
    return data;
  },
  async updateHub(id, payload) {
    const { data } = await api.patch(`/hubs/${id}`, payload);
    return data;
  },
};

export const parcelService = {
  async createParcel(payload) {
    const { data } = await api.post('/parcels', payload);
    return data;
  },
  async getMyParcels(status) {
    const params = status && status !== 'All' ? { status } : undefined;
    const { data } = await api.get('/parcels/my', { params });
    return data;
  },
  async getAllParcels(status) {
    const params = status && status !== 'All' ? { status } : undefined;
    const { data } = await api.get('/parcels', { params });
    return data;
  },
  async trackParcel(trackingId) {
    const { data } = await api.get(`/parcels/track/${encodeURIComponent(trackingId.trim())}`);
    return data;
  },
  async cancelParcel(id) {
    const { data } = await api.patch(`/parcels/${id}/cancel`);
    return data;
  },
  async updateParcelStatus(id, status) {
    const { data } = await api.patch(`/parcels/${id}/status`, { status });
    return data;
  },
};

export default api;
