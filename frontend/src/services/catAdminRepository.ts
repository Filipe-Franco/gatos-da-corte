import { CatHealthRecord, CatHealthRecordDraft, CatPhoto, CatPhotoDraft } from '../types/catAdmin';
import { apiListAll, apiRequest } from './apiClient';
import type { CatPhotoFile } from '../features/cats/pickCatPhoto';

interface ApiPhoto {
  id: string;
  catId: string;
  url: string;
  altText: string | null;
  isCover: boolean;
  position: number;
}

interface ApiHealthRecord {
  id: string;
  catId: string;
  recordType: string;
  title: string;
  notes: string | null;
  occurredOn: string | null;
  nextDueOn: string | null;
}

function fromPhoto(photo: ApiPhoto): CatPhoto {
  return {
    id: photo.id, catId: photo.catId, url: photo.url,
    altText: photo.altText || '', isCover: photo.isCover,
  };
}

function fromHealth(record: ApiHealthRecord): CatHealthRecord {
  return {
    id: record.id, catId: record.catId, recordType: record.recordType,
    title: record.title, notes: record.notes || '',
    occurredOn: record.occurredOn || '', nextDueOn: record.nextDueOn || '',
  };
}

function toHealth(draft: CatHealthRecordDraft) {
  return {
    recordType: draft.recordType,
    title: draft.title,
    notes: draft.notes || null,
    occurredOn: draft.occurredOn || null,
    nextDueOn: draft.nextDueOn || null,
  };
}

export const catAdminRepository = {
  async uploadPhoto(catId: string, asset: CatPhotoFile, altText: string): Promise<CatPhoto> {
    const body = new FormData();
    body.append('file', asset.file, asset.name);
    body.append('alt_text', altText.trim());
    return fromPhoto(await apiRequest<ApiPhoto>(`/admin/cats/${catId}/photos/upload`, { method: 'POST', body }));
  },
  async listPhotos(catId: string): Promise<CatPhoto[]> {
    return (await apiListAll<ApiPhoto>(`/admin/cats/${catId}/photos`)).map(fromPhoto);
  },

  async addPhoto(catId: string, draft: CatPhotoDraft): Promise<CatPhoto> {
    const existing = await this.listPhotos(catId);
    return fromPhoto(await apiRequest<ApiPhoto>(`/admin/cats/${catId}/photos`, {
      method: 'POST',
      body: JSON.stringify({ ...draft, position: existing.length, isCover: existing.length === 0 }),
    }));
  },

  async updatePhoto(catId: string, id: string, draft: CatPhotoDraft): Promise<CatPhoto> {
    return fromPhoto(await apiRequest<ApiPhoto>(`/admin/cats/${catId}/photos/${id}`, {
      method: 'PATCH', body: JSON.stringify(draft),
    }));
  },

  async setCover(catId: string, id: string): Promise<void> {
    await apiRequest<ApiPhoto>(`/admin/cats/${catId}/photos/${id}`, {
      method: 'PATCH', body: JSON.stringify({ isCover: true }),
    });
  },

  async removePhoto(catId: string, id: string): Promise<void> {
    const photos = await this.listPhotos(catId);
    await apiRequest<void>(`/admin/cats/${catId}/photos/${id}`, { method: 'DELETE' });
    // Ao remover a capa, escolhemos outra foto para não deixar o perfil sem destaque.
    if (photos.find((photo) => photo.id === id)?.isCover) {
      const next = photos.find((photo) => photo.id !== id);
      if (next) await this.setCover(catId, next.id);
    }
  },

  async listRecords(catId: string): Promise<CatHealthRecord[]> {
    return (await apiListAll<ApiHealthRecord>(`/admin/cats/${catId}/health-records`)).map(fromHealth);
  },

  async addRecord(catId: string, draft: CatHealthRecordDraft): Promise<CatHealthRecord> {
    return fromHealth(await apiRequest<ApiHealthRecord>(`/admin/cats/${catId}/health-records`, {
      method: 'POST', body: JSON.stringify(toHealth(draft)),
    }));
  },

  async updateRecord(catId: string, id: string, draft: CatHealthRecordDraft): Promise<CatHealthRecord> {
    return fromHealth(await apiRequest<ApiHealthRecord>(`/admin/cats/${catId}/health-records/${id}`, {
      method: 'PATCH', body: JSON.stringify(toHealth(draft)),
    }));
  },

  async removeRecord(catId: string, id: string): Promise<void> {
    await apiRequest<void>(`/admin/cats/${catId}/health-records/${id}`, { method: 'DELETE' });
  },
};
