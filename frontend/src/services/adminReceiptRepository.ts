import { adoptionRepository } from './adoptionRepository';
import { catRepository } from './catRepository';
import { medicationRepository } from './medicationRepository';
import { getAdminReceiptExample } from '../mocks/adminReceiptExamples';
import { mockAdminDemoSubmissions } from '../mocks/adminDemoSubmissions';
import { mockAdminReceiptStatuses } from '../mocks/adminReceiptStatuses';
import { mockCats } from '../mocks/cats';
import { AdminReceiptItem, ReceiptKind, ReceiptStatus } from '../types/adminReceipt';
import { apiRequest } from './apiClient';

export type { AdminReceiptItem, ReceiptKind } from '../types/adminReceipt';

const housingNames = { house: 'Casa', apartment: 'Apartamento', other: 'Outro' };
const urgencyNames = { low: 'Baixa', medium: 'Média', high: 'Alta' };
const shown = (value?: string) => value?.trim() || 'Não informado';
type ApiMedication = { id: string; protocol: string; status: string; personName: string | null; personEmail: string | null; personPhoneWhatsApp: string | null; catName: string | null; catAge: string | null; requestReason: string | null; diagnosis: string | null; dosage: string | null; urgency: 'low' | 'medium' | 'high' | null; pickupAvailability: string | null };
type ApiAttachment = { id: string; name: string; mimeType: string; sizeBytes: number };
const medicationStatus = (status: string): ReceiptStatus => status === 'under_review' || status === 'needs_information' ? 'in_review' : status === 'approved' || status === 'completed' ? 'approved' : status === 'rejected' || status === 'cancelled' ? 'rejected' : 'pending';

function demoItem(kind: ReceiptKind, protocol: string, catName?: string): AdminReceiptItem | undefined {
  const demo = mockAdminDemoSubmissions.find(protocol);
  if (!demo || demo.kind !== kind) return undefined;
  const base = { protocol, kind, source: 'demo' as const, status: mockAdminReceiptStatuses.get(kind, protocol) };
  if (demo.kind === 'adoption') {
    const input = demo.input;
    return { ...base, summary: `${input.applicantName} · ${catName ?? input.catId}`, sections: [
      { title: 'Gato de interesse', fields: [{ label: 'Gato', value: catName ?? input.catId }, { label: 'ID do gato', value: input.catId }] },
      { title: 'Contato', fields: [
        { label: 'Nome', value: input.applicantName }, { label: 'Telefone', value: input.applicantPhone },
        { label: 'E-mail', value: shown(input.applicantEmail) }, { label: 'Cidade', value: shown(input.city) },
      ] },
      { title: 'Interesse', fields: [
        { label: 'Moradia', value: input.housingType ? housingNames[input.housingType] : 'Não informado' },
        { label: 'Outros animais', value: input.hasOtherAnimals === undefined ? 'Não informado' : input.hasOtherAnimals ? 'Sim' : 'Não' },
        { label: 'Motivos', value: shown(input.adoptionReasons) },
        { label: 'Consentimento', value: input.consentPrivacy ? 'Sim' : 'Não' },
      ] },
    ] };
  }
  const input = demo.input;
  return { ...base, summary: `${shown(input.personName)} · ${shown(input.catName)}`, sections: [
    { title: 'Pessoa', fields: [
      { label: 'Nome', value: shown(input.personName) }, { label: 'E-mail', value: shown(input.personEmail) },
      { label: 'Telefone / WhatsApp', value: shown(input.personPhoneWhatsApp) },
    ] },
    { title: 'Felino e pedido', fields: [
      { label: 'Gato', value: shown(input.catName) }, { label: 'Idade', value: shown(input.catAge) },
      { label: 'Motivo', value: shown(input.requestReason) }, { label: 'Diagnóstico', value: shown(input.diagnosis) },
      { label: 'Dosagem', value: shown(input.dosage) }, { label: 'Urgência', value: input.urgency ? urgencyNames[input.urgency] : 'Não informada' },
    ] },
    { title: 'Retirada e anexos', fields: [
      { label: 'Disponibilidade', value: shown(input.pickupAvailability) },
      { label: 'Anexos', value: `${input.attachments.length} arquivos fictícios; nenhum arquivo real armazenado` },
      { label: 'Nomes de exemplo', value: input.attachments.map((file) => file.name).join(', ') || 'Nenhum' },
    ] },
  ] };
}

export const receiptRepository = {
  async list(kind: ReceiptKind): Promise<AdminReceiptItem[]> {
    if (kind === 'medication') {
      const page = await apiRequest<{ items: ApiMedication[] }>('/admin/medication-requests?limit=100');
      return Promise.all(page.items.map(async (item): Promise<AdminReceiptItem> => {
        const files = await apiRequest<ApiAttachment[]>(`/admin/medication-requests/${item.id}/attachments`);
        return { protocol: item.protocol, kind, source: 'session', status: medicationStatus(item.status),
          summary: `${shown(item.personName ?? undefined)} · ${shown(item.catName ?? undefined)}`,
          sections: [
            { title: 'Pessoa', fields: [{ label: 'Nome', value: shown(item.personName ?? undefined) }, { label: 'E-mail', value: shown(item.personEmail ?? undefined) }, { label: 'Telefone', value: shown(item.personPhoneWhatsApp ?? undefined) }] },
            { title: 'Felino e pedido', fields: [{ label: 'Gato', value: shown(item.catName ?? undefined) }, { label: 'Idade', value: shown(item.catAge ?? undefined) }, { label: 'Motivo', value: shown(item.requestReason ?? undefined) }, { label: 'Diagnóstico', value: shown(item.diagnosis ?? undefined) }, { label: 'Dosagem', value: shown(item.dosage ?? undefined) }, { label: 'Urgência', value: item.urgency ? urgencyNames[item.urgency] : 'Não informada' }] },
            { title: 'Retirada e anexos', fields: [{ label: 'Disponibilidade', value: shown(item.pickupAvailability ?? undefined) }, { label: 'Anexos armazenados', value: String(files.length) }, { label: 'Arquivos', value: files.map((file) => `${file.name} (${Math.ceil(file.sizeBytes / 1024)} KB)`).join(', ') || 'Nenhum' }] },
          ] };
      }));
    }
    const [receipts, cats] = await Promise.all([adoptionRepository.listReceipts(), catRepository.list()]);
    const names = new Map([...mockCats, ...cats].map((cat) => [cat.id, cat.name]));
    const items: AdminReceiptItem[] = receipts.map((item) => demoItem(kind, item.protocol, names.get(item.catId)) ?? ({
      protocol: item.protocol, kind, source: 'session', status: mockAdminReceiptStatuses.get(kind, item.protocol),
      summary: `Gato: ${names.get(item.catId) ?? item.catId}`,
      sections: [{ title: 'Resumo da simulação', fields: [
        { label: 'Gato de interesse', value: names.get(item.catId) ?? item.catId },
        { label: 'ID do gato', value: item.catId },
        { label: 'Dados da pessoa', value: 'Não armazenados nesta fase' },
      ] }],
    }));
    const example = getAdminReceiptExample(kind);
    return [...items, { ...example, status: mockAdminReceiptStatuses.get(kind, example.protocol) }];
  },
  async updateStatus(kind: ReceiptKind, protocol: string, status: ReceiptStatus): Promise<void> {
    if (kind === 'medication') {
      const page = await apiRequest<{ items: ApiMedication[] }>('/admin/medication-requests?limit=100');
      const item = page.items.find((row) => row.protocol === protocol);
      if (!item) throw new Error('RECEIPT_NOT_FOUND');
      await apiRequest(`/admin/medication-requests/${item.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: { pending: 'submitted', in_review: 'under_review', approved: 'approved', rejected: 'rejected' }[status] }) });
      return;
    }
    const items = await receiptRepository.list(kind);
    if (!items.some((item) => item.protocol === protocol)) throw new Error('RECEIPT_NOT_FOUND');
    mockAdminReceiptStatuses.set(kind, protocol, status);
  },
  async createDemo(kind: ReceiptKind): Promise<string> {
    if (kind === 'adoption') {
      const cats = await catRepository.list();
      const cat = cats.find((item) => item.adoptionStatus === 'available');
      if (!cat) throw new Error('NO_AVAILABLE_CAT');
      const input = mockAdminDemoSubmissions.adoptionInput(cat.id);
      const receipt = await adoptionRepository.submit(input);
      mockAdminDemoSubmissions.add({ kind, protocol: receipt.protocol, input });
      return receipt.protocol;
    }
    const input = { ...mockAdminDemoSubmissions.medicationInput(), attachments: [], consentPrivacy: true };
    const receipt = await medicationRepository.submit(input);
    mockAdminDemoSubmissions.add({ kind, protocol: receipt.protocol, input });
    return receipt.protocol;
  },
};
