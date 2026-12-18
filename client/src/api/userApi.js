import api from './client';

export const fetchUsers = () => api.get('/users').then((r) => r.data.users);
export const fetchEngineers = () => api.get('/users/engineers').then((r) => r.data.engineers);
export const updateUserRole = (id, role) =>
  api.patch(`/users/${id}/role`, { role }).then((r) => r.data.user);
