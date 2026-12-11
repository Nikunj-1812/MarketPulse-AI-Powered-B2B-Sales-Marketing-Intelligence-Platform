import { apiClient } from '@/lib/axios';

export const usersApi = {
  list: (params) => apiClient.get('/users', { params }),
  listApprovals: (params) => apiClient.get('/users/approvals', { params }),
  get: (id) => apiClient.get(`/users/${id}`),
  getActivity: (id) => apiClient.get(`/users/${id}/activity`),
  create: (payload) => apiClient.post('/users', payload),
  invite: (payload) => apiClient.post('/users/invite', payload),
  update: (id, payload) => apiClient.put(`/users/${id}`, payload),
  changeRole: (id, role) => apiClient.patch(`/users/${id}/role`, { role }),
  changeStatus: (id, payload) => apiClient.patch(`/users/${id}/status`, payload),
  approve: (id, payload) => apiClient.post(`/users/${id}/approve`, payload),
  reject: (id, payload) => apiClient.post(`/users/${id}/reject`, payload),
  restore: (id) => apiClient.post(`/users/${id}/restore`),
  resendInvitation: (id) => apiClient.post(`/users/${id}/resend-invitation`),
  revokeSessions: (id) => apiClient.post(`/users/${id}/revoke-sessions`),
  resetPassword: (id) => apiClient.post(`/users/${id}/reset-password`),
  remove: (id) => apiClient.delete(`/users/${id}`),
  listAuditLogs: (params) => apiClient.get('/admin/audit-logs', { params }),
  getRolesPermissions: () => apiClient.get('/admin/roles-permissions'),
};
