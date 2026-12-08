import { apiClient } from '@/lib/axios';

export const activitiesApi = {
  list: (params) => apiClient.get('/activities', { params }),
};

export const campaignsApi = {
  list: (params) => apiClient.get('/campaigns', { params }),
  getDetails: (id) => apiClient.get(`/campaigns/${id}`),
  previewAudience: (payload) => apiClient.post('/campaigns/preview-audience', payload),
  create: (payload) => apiClient.post('/campaigns', payload),
  update: (id, payload) => apiClient.put(`/campaigns/${id}`, payload),
  addAccounts: (id, companyIds) =>
    apiClient.post(`/campaigns/${id}/accounts`, { companyIds }),
  syncAudience: (id) => apiClient.post(`/campaigns/${id}/sync-audience`),
  removeAccount: (id, companyId) =>
    apiClient.delete(`/campaigns/${id}/accounts/${companyId}`),
  simulateEngagement: (id, payload) =>
    apiClient.post(`/campaigns/${id}/simulate-engagement`, payload),
  archive: (id) => apiClient.delete(`/campaigns/${id}`),
  bulkArchive: (ids) => apiClient.post('/campaigns/bulk-archive', { ids }),
};

export const tasksApi = {
  list: (params) => apiClient.get('/tasks', { params }),
  create: (payload) => apiClient.post('/tasks', payload),
  update: (id, payload) => apiClient.put(`/tasks/${id}`, payload),
  complete: (id) => apiClient.patch(`/tasks/${id}/complete`),
  bulkComplete: (ids) => apiClient.post('/tasks/bulk-complete', { ids }),
  remove: (id) => apiClient.delete(`/tasks/${id}`),
};

export const notificationsApi = {
  list: (params) => apiClient.get('/notifications', { params }),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`),
  markAllRead: () => apiClient.patch('/notifications/read-all'),
};

export const analyticsApi = {
  getDashboard: (params) => apiClient.get('/analytics/dashboard', { params }),
};
