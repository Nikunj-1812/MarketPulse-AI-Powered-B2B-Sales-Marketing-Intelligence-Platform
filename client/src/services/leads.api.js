import { apiClient } from '@/lib/axios';

export const leadsApi = {
  list: (params) => apiClient.get('/leads', { params }),
  getById: (id) => apiClient.get(`/leads/${id}`),
  create: (payload) => apiClient.post('/leads', payload),
  update: (id, payload) => apiClient.put(`/leads/${id}`, payload),
  bulkUpdate: (payload) => apiClient.post('/leads/bulk-update', payload),
  addNote: (id, content) => apiClient.post(`/leads/${id}/notes`, { content }),
  remove: (id) => apiClient.delete(`/leads/${id}`),
};
