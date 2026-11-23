import { InfoSection } from '../types/info';
import { ApiError, apiListAll, apiRequest } from './apiClient';

async function get(path: string): Promise<InfoSection | undefined> {
  try { return await apiRequest<InfoSection>(path); }
  catch (error) { if (error instanceof ApiError && error.status === 404) return undefined; throw error; }
}

export const infoRepository = {
  list(): Promise<InfoSection[]> { return apiListAll('/info-sections'); },
  listForAdmin(): Promise<InfoSection[]> { return apiListAll('/admin/info-sections'); },
  getById(id: string): Promise<InfoSection | undefined> { return get(`/info-sections/${id}`); },
  getForAdmin(id: string): Promise<InfoSection | undefined> { return get(`/admin/info-sections/${id}`); },
  create(input: InfoSection): Promise<InfoSection> {
    return apiRequest('/admin/info-sections', { method: 'POST', body: JSON.stringify(input) });
  },
  updateDetails(id: string, input: Omit<InfoSection, 'id'>): Promise<InfoSection> {
    return apiRequest(`/admin/info-sections/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
  },
  update(id: string, body: string): Promise<InfoSection> {
    return apiRequest(`/admin/info-sections/${id}`, { method: 'PATCH', body: JSON.stringify({ body }) });
  },
  remove(id: string): Promise<void> { return apiRequest(`/admin/info-sections/${id}`, { method: 'DELETE' }); },
};
