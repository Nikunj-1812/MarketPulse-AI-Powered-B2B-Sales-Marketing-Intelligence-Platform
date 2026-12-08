import { apiClient } from '@/lib/axios';

export const contactsApi = {
  list: (params) => apiClient.get('/contacts', { params }),
  create: (payload) => apiClient.post('/contacts', payload),
  update: (id, payload) => apiClient.put(`/contacts/${id}`, payload),
  remove: (id) => apiClient.delete(`/contacts/${id}`),
  bulkDelete: (ids) => apiClient.post('/contacts/bulk-delete', { ids }),
};
