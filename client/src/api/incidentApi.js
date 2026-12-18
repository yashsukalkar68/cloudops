import api from './client';

export const fetchIncidents = (filters = {}) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  return api.get('/incidents', { params }).then((r) => r.data);
};
export const fetchIncident = (id) => api.get(`/incidents/${id}`).then((r) => r.data.incident);
export const createIncident = (data) => api.post('/incidents', data).then((r) => r.data.incident);
export const updateStatus = (id, status) =>
  api.patch(`/incidents/${id}/status`, { status }).then((r) => r.data.incident);
export const updatePriority = (id, priority) =>
  api.patch(`/incidents/${id}/priority`, { priority }).then((r) => r.data.incident);
export const assignIncident = (id, engineerId) =>
  api.patch(`/incidents/${id}/assign`, { engineerId }).then((r) => r.data.incident);
export const addComment = (id, text, type) =>
  api.post(`/incidents/${id}/comments`, { text, type }).then((r) => r.data.incident);
export const deleteIncident = (id) => api.delete(`/incidents/${id}`).then((r) => r.data);
