import { apiClient } from '@/lib/axios';

export const companiesApi = {
  list: (params) => apiClient.get('/companies', { params }),
  getDetails: (id) => apiClient.get(`/companies/${id}`),
  create: (payload) => apiClient.post('/companies', payload),
  update: (id, payload) => apiClient.put(`/companies/${id}`, payload),
  archive: (id) => apiClient.delete(`/companies/${id}`),
  bulkArchive: (ids) => apiClient.post('/companies/bulk-archive', { ids }),
  recalculateIntent: (id) => apiClient.post(`/companies/${id}/recalculate-intent`),
};
