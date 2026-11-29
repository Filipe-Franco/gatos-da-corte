import { Campaign, CampaignDraft } from '../types/campaign';
import { ApiError, apiListAll, apiRequest } from './apiClient';

interface ApiCampaign {
  id: string;
  title: string;
  description: string;
  goalCents: number;
  raisedCents: number;
  pixKey?: string | null;
  startsOn: string | null;
  endsOn: string | null;
  published?: boolean;
}

function daysUntil(endsOn: string | null): number | undefined {
  if (!endsOn) return undefined;
  const [year, month, day] = endsOn.split('-').map(Number);
  const today = new Date();
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.max(0, Math.ceil((Date.UTC(year, month - 1, day) - todayUtc) / 86400000));
}

function fromApi(item: ApiCampaign): Campaign {
  // A API pública omite pixKey; o Pix oficial exibido pelo app é independente da campanha.
  return {
    id: item.id, title: item.title, description: item.description,
    goalCents: item.goalCents, raisedCents: item.raisedCents,
    pixKey: item.pixKey ?? undefined, startsOn: item.startsOn, endsOn: item.endsOn,
    daysRemaining: daysUntil(item.endsOn), published: item.published ?? true,
  };
}

function toApi(input: CampaignDraft) {
  return {
    title: input.title.trim(), description: input.description.trim(),
    goalCents: input.goalCents, raisedCents: input.raisedCents,
    pixKey: input.pixKey?.trim() || null, startsOn: input.startsOn || null,
    endsOn: input.endsOn || null, published: input.published,
  };
}

async function get(path: string): Promise<Campaign | undefined> {
  try {
    return fromApi(await apiRequest<ApiCampaign>(path));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export const campaignRepository = {
  async list(): Promise<Campaign[]> {
    return (await apiListAll<ApiCampaign>('/campaigns')).map(fromApi);
  },
  async listForAdmin(): Promise<Campaign[]> {
    return (await apiListAll<ApiCampaign>('/admin/campaigns')).map(fromApi);
  },
  getById(id: string): Promise<Campaign | undefined> {
    return get(`/campaigns/${id}`);
  },
  getForAdminById(id: string): Promise<Campaign | undefined> {
    return get(`/admin/campaigns/${id}`);
  },
  async create(input: CampaignDraft): Promise<Campaign> {
    return fromApi(await apiRequest<ApiCampaign>('/admin/campaigns', { method: 'POST', body: JSON.stringify(toApi(input)) }));
  },
  async update(id: string, input: CampaignDraft): Promise<Campaign> {
    return fromApi(await apiRequest<ApiCampaign>(`/admin/campaigns/${id}`, { method: 'PATCH', body: JSON.stringify(toApi(input)) }));
  },
  async remove(id: string): Promise<void> {
    await apiRequest<void>(`/admin/campaigns/${id}`, { method: 'DELETE' });
  },
};
