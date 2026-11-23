import { MedicationRequestInput, MedicationRequestReceipt } from '../types/medication';
import { apiRequest } from './apiClient';

export const medicationRepository = {
  async submit(input: MedicationRequestInput): Promise<MedicationRequestReceipt> {
    const { attachments, ...fields } = input;
    const body = new FormData();
    body.append('payload_json', JSON.stringify({ ...fields, consentPrivacy: true }));
    attachments.forEach((file) => body.append('files', {
      uri: file.uri, name: file.name, type: file.mimeType || 'application/octet-stream',
    } as unknown as Blob));
    return apiRequest<MedicationRequestReceipt>('/medication-requests/with-attachments', { method: 'POST', body });
  },

  async listReceipts(): Promise<MedicationRequestReceipt[]> {
    const page = await apiRequest<{ items: Array<{ protocol: string }> }>('/admin/medication-requests?limit=100');
    return page.items.map((item) => ({ protocol: item.protocol, attachmentCount: 0 }));
  },
};
