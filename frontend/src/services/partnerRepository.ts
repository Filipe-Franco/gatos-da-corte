import { Partner } from '../types/partner';
import { ApiError, apiListAll, apiRequest } from './apiClient';

interface ApiPartnerSocial { platform: Partner['socials'][number]['platform']; label: string; url: string | null }
interface ApiPartner {
  id: string; name: string; category: Partner['category']; description: string;
  position: number; published?: boolean; socials: ApiPartnerSocial[];
}

const fromApi = (item: ApiPartner): Partner => ({
  id: item.id, name: item.name, category: item.category, description: item.description,
  position: item.position, published: item.published ?? true,
  socials: item.socials.map((social) => ({ platform: social.platform, label: social.label, url: social.url ?? undefined })),
});

const toApi = (input: Omit<Partner, 'id'>) => ({
  name: input.name.trim(), category: input.category, description: input.description.trim(),
  position: input.position ?? 0, published: input.published ?? false,
  socials: input.socials.map((social) => ({ platform: social.platform, label: social.label.trim(), url: social.url || null })),
});

async function get(path: string): Promise<Partner | undefined> {
  try { return fromApi(await apiRequest<ApiPartner>(path)); }
  catch (error) { if (error instanceof ApiError && error.status === 404) return undefined; throw error; }
}

export const partnerRepository = {
  async list(): Promise<Partner[]> { return (await apiListAll<ApiPartner>('/partners')).map(fromApi); },
  async listForAdmin(): Promise<Partner[]> { return (await apiListAll<ApiPartner>('/admin/partners')).map(fromApi); },
  getById(id: string): Promise<Partner | undefined> { return get(`/partners/${id}`); },
  getForAdminById(id: string): Promise<Partner | undefined> { return get(`/admin/partners/${id}`); },
  async create(input: Omit<Partner, 'id'>): Promise<Partner> {
    return fromApi(await apiRequest<ApiPartner>('/admin/partners', { method: 'POST', body: JSON.stringify(toApi(input)) }));
  },
  async update(id: string, input: Omit<Partner, 'id'>): Promise<Partner> {
    return fromApi(await apiRequest<ApiPartner>(`/admin/partners/${id}`, { method: 'PATCH', body: JSON.stringify(toApi(input)) }));
  },
  async remove(id: string): Promise<void> { await apiRequest<void>(`/admin/partners/${id}`, { method: 'DELETE' }); },
};
