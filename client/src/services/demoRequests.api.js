import { apiClient } from '@/lib/axios';

export const demoRequestsApi = {
  submit: (payload) => apiClient.post('/demo-requests', payload),
  list: (params) => apiClient.get('/demo-requests', { params }),
  updateStatus: (id, status) =>
    apiClient.patch(`/demo-requests/${id}/status`, { status }),
};
