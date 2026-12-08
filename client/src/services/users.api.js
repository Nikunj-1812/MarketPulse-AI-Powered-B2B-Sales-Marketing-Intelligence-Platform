import { apiClient } from '@/lib/axios';

export const usersApi = {
  list: (params) => apiClient.get('/users', { params }),
  create: (payload) => apiClient.post('/users', payload),
  update: (id, payload) => apiClient.put(`/users/${id}`, payload),
  remove: (id) => apiClient.delete(`/users/${id}`),
};
