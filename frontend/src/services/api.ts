import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  getCurrentUser: () => api.get('/auth/me'),
};

export const notificationAPI = {
  send: (data: any) => api.post('/notifications', data),
  sendMultiChannel: (data: any) => api.post('/notifications/multi-channel', data),
  sendBatch: (data: any) => api.post('/notifications/batch', data),
  getAll: (params?: any) => api.get('/notifications', { params }),
  getById: (id: string) => api.get(`/notifications/${id}`),
  getStats: (days?: number) => api.get('/notifications/stats', { params: { days } }),
  cancel: (id: string) => api.post(`/notifications/${id}/cancel`),
  retry: (id: string) => api.post(`/notifications/${id}/retry`),
};

export const templateAPI = {
  getAll: (channel?: string) => api.get('/templates', { params: { channel } }),
  getById: (id: string) => api.get(`/templates/${id}`),
  create: (data: any) => api.post('/templates', data),
  update: (id: string, data: any) => api.put(`/templates/${id}`, data),
  delete: (id: string) => api.delete(`/templates/${id}`),
  preview: (id: string, data: any) => api.post(`/templates/${id}/preview`, { data }),
  validate: (template: string) => api.post('/templates/validate', { template }),
  extractVariables: (template: string) => api.post('/templates/extract-variables', { template }),
};

export default api;
