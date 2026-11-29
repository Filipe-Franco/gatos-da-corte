import { AdminAdoptionApplication, AdoptionApiStatus, adoptionRepository } from './adoptionRepository';
import { catRepository } from './catRepository';
import { apiListAll, apiRequest } from './apiClient';
import { AdminReceiptItem, ReceiptKind, ReceiptStatus } from '../types/adminReceipt';

export type { AdminReceiptItem, ReceiptKind } from '../types/adminReceipt';

const housingNames = { house: 'Casa', apartment: 'Apartamento', other: 'Outro' };
const urgencyNames = { low: 'Baixa', medium: 'Média', high: 'Alta' };
const shown = (value?: string | null) => value?.trim() || 'Não informado';
type ApiMedication = { id: string; protocol: string; status: string; personName: string | null; personEmail: string | null; personPhoneWhatsapp: string | null; catName: string | null; catAge: string | null; requestReason: string | null; diagnosis: string | null; dosage: string | null; urgency: 'low' | 'medium' | 'high' | null; pickupAvailability: string | null };
type ApiAttachment = { id: string; name: string; mimeType: string; sizeBytes: number };
// A API tem sete estados; a fila mobile os agrupa em quatro rótulos de leitura.
// A transição permitida continua sendo validada no backend.
const receiptStatus = (status: string): ReceiptStatus => status === 'under_review' || status === 'needs_information' ? 'in_review' : status === 'approved' || status === 'completed' ? 'approved' : status === 'rejected' || status === 'cancelled' ? 'rejected' : 'pending';
const apiStatus: Record<ReceiptStatus, AdoptionApiStatus> = { pending: 'submitted', in_review: 'under_review', approved: 'approved', rejected: 'rejected' };

function adoptionItem(item: AdminAdoptionApplication, catName: string): AdminReceiptItem {
  const answers = item.answers ?? {};
  return {
    protocol: item.protocol, kind: 'adoption', source: 'api', status: receiptStatus(item.status),
    summary: `${item.applicantName} · ${catName}`,
    sections: [
      { title: 'Gato de interesse', fields: [{ label: 'Gato', value: catName }, { label: 'ID do gato', value: item.catId }] },
      { title: 'Contato', fields: [
        { label: 'Nome', value: item.applicantName }, { label: 'Telefone', value: item.applicantPhone },
        { label: 'E-mail', value: shown(item.applicantEmail) }, { label: 'Cidade', value: shown(item.city) },
      ] },
      { title: 'Interesse', fields: [
        { label: 'Moradia', value: answers.housingType ? housingNames[answers.housingType] : 'Não informado' },
        { label: 'Outros animais', value: answers.hasOtherAnimals === undefined ? 'Não informado' : answers.hasOtherAnimals ? 'Sim' : 'Não' },
        { label: 'Motivos', value: shown(answers.adoptionReasons) },
        { label: 'Consentimento', value: item.consentPrivacy ? 'Sim' : 'Não' },
      ] },
    ],
  };
}

export const receiptRepository = {
  async list(kind: ReceiptKind): Promise<AdminReceiptItem[]> {
    if (kind === 'adoption') {
      const [applications, cats] = await Promise.all([adoptionRepository.listForAdmin(), catRepository.listForAdmin()]);
      const names = new Map(cats.map((cat) => [cat.id, cat.name]));
      return applications.map((item) => adoptionItem(item, names.get(item.catId) ?? item.catId));
    }
    const medications = await apiListAll<ApiMedication>('/admin/medication-requests');
    // Metadados dos anexos vêm de uma rota privada separada da listagem de pedidos.
    return Promise.all(medications.map(async (item): Promise<AdminReceiptItem> => {
      const files = await apiRequest<ApiAttachment[]>(`/admin/medication-requests/${item.id}/attachments`);
      return { protocol: item.protocol, kind, source: 'api', status: receiptStatus(item.status),
        summary: `${shown(item.personName)} · ${shown(item.catName)}`,
        sections: [
          { title: 'Pessoa', fields: [{ label: 'Nome', value: shown(item.personName) }, { label: 'E-mail', value: shown(item.personEmail) }, { label: 'Telefone', value: shown(item.personPhoneWhatsapp) }] },
          { title: 'Felino e pedido', fields: [{ label: 'Gato', value: shown(item.catName) }, { label: 'Idade', value: shown(item.catAge) }, { label: 'Motivo', value: shown(item.requestReason) }, { label: 'Diagnóstico', value: shown(item.diagnosis) }, { label: 'Dosagem', value: shown(item.dosage) }, { label: 'Urgência', value: item.urgency ? urgencyNames[item.urgency] : 'Não informada' }] },
          { title: 'Retirada e anexos', fields: [{ label: 'Disponibilidade', value: shown(item.pickupAvailability) }, { label: 'Anexos armazenados', value: String(files.length) }, { label: 'Arquivos', value: files.map((file) => `${file.name} (${Math.ceil(file.sizeBytes / 1024)} KB)`).join(', ') || 'Nenhum' }] },
        ] };
    }));
  },

  async updateStatus(kind: ReceiptKind, protocol: string, status: ReceiptStatus): Promise<void> {
    if (kind === 'adoption') {
      const item = (await adoptionRepository.listForAdmin()).find((row) => row.protocol === protocol);
      if (!item) throw new Error('RECEIPT_NOT_FOUND');
      await adoptionRepository.updateStatus(item.id, apiStatus[status]);
      return;
    }
    const item = (await apiListAll<ApiMedication>('/admin/medication-requests')).find((row) => row.protocol === protocol);
    if (!item) throw new Error('RECEIPT_NOT_FOUND');
    await apiRequest(`/admin/medication-requests/${item.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: { pending: 'submitted', in_review: 'under_review', approved: 'approved', rejected: 'rejected' }[status] }) });
  },
};
