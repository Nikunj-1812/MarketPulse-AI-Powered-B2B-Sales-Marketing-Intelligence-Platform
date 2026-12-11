import { apiClient } from '@/lib/axios';

export const teamsApi = {
  list: () => apiClient.get('/teams'),
  create: (payload) => apiClient.post('/teams', payload),
  update: (id, payload) => apiClient.patch(`/teams/${id}`, payload),
  addMember: (teamId, userId) => apiClient.post(`/teams/${teamId}/members`, { userId }),
  removeMember: (teamId, userId) => apiClient.delete(`/teams/${teamId}/members/${userId}`),
};
