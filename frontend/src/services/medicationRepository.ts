import { MedicationRequestInput, MedicationRequestReceipt } from '../types/medication';
import { apiRequest } from './apiClient';

export const medicationRepository = {
  async submit(input: MedicationRequestInput): Promise<MedicationRequestReceipt> {
    const { attachments, personPhoneWhatsApp, ...fields } = input;
    const body = new FormData();
    // O campo do formulário usa WhatsApp; o schema da API espera o alias personPhoneWhatsapp.
    body.append('payload_json', JSON.stringify({
      ...fields,
      ...(personPhoneWhatsApp ? { personPhoneWhatsapp: personPhoneWhatsApp } : {}),
      consentPrivacy: true,
    }));
    attachments.forEach((attachment) => {
      if (!attachment.file) throw new Error('Não foi possível ler um dos anexos.');
      // Expo SDK 57 envia File/Blob no multipart, não o objeto { uri, name, type } antigo.
      body.append('files', attachment.file, attachment.name);
    });
    return apiRequest<MedicationRequestReceipt>('/medication-requests/with-attachments', { method: 'POST', body });
  },

  async listReceipts(): Promise<MedicationRequestReceipt[]> {
    const page = await apiRequest<{ items: Array<{ protocol: string }> }>('/admin/medication-requests?limit=100');
    return page.items.map((item) => ({ protocol: item.protocol, attachmentCount: 0 }));
  },
};
