import { AdoptionStatus, CareStatus, Cat, CatDraft, Sex } from '../types/cat';
import { ApiError, apiListAll, apiRequest } from './apiClient';

interface ApiCat {
  id: string;
  name: string;
  sex: Sex;
  birthDate: string | null;
  approximateAgeMonths: number | null;
  shortDescription: string | null;
  description: string | null;
  adoptionStatus: AdoptionStatus;
  careStatus: CareStatus;
  castrated: boolean;
  vaccinated: boolean;
  fivFelvNegative: boolean | null;
  traits: string[];
  coverPhoto: { url: string } | null;
  published?: boolean;
}

function ageInMonths(cat: ApiCat): number | null {
  // A idade aproximada cadastrada prevalece sobre a calculada pela data de nascimento.
  if (cat.approximateAgeMonths !== null) return cat.approximateAgeMonths;
  if (!cat.birthDate) return null;
  const born = new Date(`${cat.birthDate}T12:00:00Z`);
  const today = new Date();
  let months = (today.getUTCFullYear() - born.getUTCFullYear()) * 12 + today.getUTCMonth() - born.getUTCMonth();
  if (today.getUTCDate() < born.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

function formatAge(months: number | null): string {
  if (months === null) return 'Idade não informada';
  if (months < 12) return `${months} ${months === 1 ? 'mês' : 'meses'}`;
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  const yearLabel = `${years} ${years === 1 ? 'ano' : 'anos'}`;
  return remainder ? `${yearLabel} e ${remainder} ${remainder === 1 ? 'mês' : 'meses'}` : yearLabel;
}

export function parseAgeLabel(label: string): number {
  const normalized = label.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const years = /^(\d+)\s+anos?(?:\s+e\s+(\d+)\s+mes(?:es)?)?$/.exec(normalized);
  if (years) return Number(years[1]) * 12 + Number(years[2] || 0);
  const months = /^(\d+)\s+mes(?:es)?$/.exec(normalized);
  if (months) return Number(months[1]);
  throw new Error('INVALID_AGE_LABEL');
}

function fromApi(cat: ApiCat): Cat {
  return {
    id: cat.id,
    name: cat.name,
    ageLabel: formatAge(ageInMonths(cat)),
    sex: cat.sex,
    shortDescription: cat.shortDescription || '',
    description: cat.description || '',
    adoptionStatus: cat.adoptionStatus,
    careStatus: cat.careStatus,
    castrated: cat.castrated,
    vaccinated: cat.vaccinated,
    fivFelvNegative: cat.fivFelvNegative ?? undefined,
    traits: cat.traits,
    imageUrl: cat.coverPhoto?.url,
    published: cat.published ?? true,
  };
}

function toApi(input: CatDraft) {
  // A tela edita idade legível; o contrato da API persiste meses aproximados.
  return {
    name: input.name.trim(),
    sex: input.sex,
    birthDate: null,
    approximateAgeMonths: parseAgeLabel(input.ageLabel),
    shortDescription: input.shortDescription.trim(),
    description: input.description.trim(),
    adoptionStatus: input.adoptionStatus,
    careStatus: input.careStatus,
    castrated: input.castrated,
    vaccinated: input.vaccinated,
    fivFelvNegative: input.fivFelvNegative ?? null,
    traits: input.traits,
    published: input.published ?? true,
  };
}

async function getCat(path: string): Promise<Cat | undefined> {
  try {
    return fromApi(await apiRequest<ApiCat>(path));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
}

export const catRepository = {
  async list(): Promise<Cat[]> {
    return (await apiListAll<ApiCat>('/cats')).map(fromApi);
  },

  async listForAdmin(): Promise<Cat[]> {
    return (await apiListAll<ApiCat>('/admin/cats')).map(fromApi);
  },

  getById(id: string): Promise<Cat | undefined> {
    return getCat(`/cats/${id}`);
  },

  getForAdminById(id: string): Promise<Cat | undefined> {
    return getCat(`/admin/cats/${id}`);
  },

  async create(input: CatDraft): Promise<Cat> {
    if (input.imageUrl) throw new Error('PHOTO_CREATE_SEPARATELY');
    return fromApi(await apiRequest<ApiCat>('/admin/cats', {
      method: 'POST', body: JSON.stringify(toApi(input)),
    }));
  },

  async update(id: string, input: CatDraft): Promise<Cat> {
    return fromApi(await apiRequest<ApiCat>(`/admin/cats/${id}`, {
      method: 'PATCH', body: JSON.stringify(toApi(input)),
    }));
  },

  async remove(id: string): Promise<void> {
    await apiRequest<void>(`/admin/cats/${id}`, { method: 'DELETE' });
  },
};
