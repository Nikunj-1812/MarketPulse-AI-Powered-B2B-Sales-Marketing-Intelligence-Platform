import { apiClient } from '@/lib/axios';

export const profileApi = {
  get: () => apiClient.get('/profile'),
  update: (payload) => apiClient.patch('/profile', payload),
  uploadAvatar: (formData) =>
    apiClient.post('/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  changePassword: (payload) => apiClient.patch('/profile/password', payload),
  getPreferences: () => apiClient.get('/profile/preferences'),
  updatePreferences: (payload) => apiClient.patch('/profile/preferences', payload),
  listSessions: () => apiClient.get('/profile/sessions'),
  revokeSession: (id) => apiClient.delete(`/profile/sessions/${id}`),
  revokeAllSessions: () => apiClient.post('/profile/sessions/revoke-all'),
  getActivity: () => apiClient.get('/profile/activity'),
};
