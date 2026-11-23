import { AdminPublication } from '../types/adminPublication';
import { ApiError, apiListAll, apiRequest } from './apiClient';

async function get(path: string): Promise<AdminPublication | undefined> {
  try { return await apiRequest<AdminPublication>(path); }
  catch (error) { if (error instanceof ApiError && error.status === 404) return undefined; throw error; }
}

export const adminPublicationRepository = {
  listForAdmin(): Promise<AdminPublication[]> { return apiListAll('/admin/publications'); },
  listPublished(): Promise<AdminPublication[]> { return apiListAll('/publications'); },
  getForAdmin(id: string): Promise<AdminPublication | undefined> { return get(`/admin/publications/${id}`); },
  getPublished(id: string): Promise<AdminPublication | undefined> { return get(`/publications/${id}`); },
  create(input: Omit<AdminPublication, 'id'>): Promise<AdminPublication> {
    return apiRequest('/admin/publications', { method: 'POST', body: JSON.stringify(input) });
  },
  update(id: string, input: Omit<AdminPublication, 'id'>): Promise<AdminPublication> {
    return apiRequest(`/admin/publications/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  },
  remove(id: string): Promise<void> { return apiRequest(`/admin/publications/${id}`, { method: 'DELETE' }); },
};
