import { NotificationPreferences } from '../types/settings';

export const initialNotificationPreferences: NotificationPreferences = {
  campaigns: true,
  adoption: true,
};

export const legalDocuments = {
  terms: {
    title: 'Termos de uso',
    body: 'Este aplicativo está em fase de desenvolvimento. Os formulários de adoção e medicamentos enviam dados ao servidor local de testes, acessível à área administrativa. Use apenas dados fictícios. As informações exibidas podem mudar antes do lançamento. Os termos oficiais serão publicados pela Gatos da Corte quando o serviço estiver disponível.',
  },
  privacy: {
    title: 'Privacidade',
    body: 'Nesta fase, os formulários de adoção e medicamentos são salvos no servidor local de desenvolvimento. Use apenas dados e arquivos fictícios. As preferências de notificações são mantidas somente durante esta sessão. A política de privacidade oficial será publicada antes da ativação dos serviços.',
  },
};
