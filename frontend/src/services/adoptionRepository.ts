import { AdoptionApplicationInput, AdoptionApplicationReceipt } from '../types/adoption';
import { apiListAll, apiRequest } from './apiClient';

export type AdoptionApiStatus = 'submitted' | 'under_review' | 'needs_information' | 'approved' | 'rejected' | 'completed' | 'cancelled';

export interface AdminAdoptionApplication {
  id: string;
  protocol: string;
  catId: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail: string | null;
  city: string | null;
  answers: { housingType?: 'house' | 'apartment' | 'other'; hasOtherAnimals?: boolean; adoptionReasons?: string };
  consentPrivacy: boolean;
  status: AdoptionApiStatus;
}

export const adoptionRepository = {
  // O backend só habilita o envio e a gestão de adoção em APP_ENV=development.
  submit(input: AdoptionApplicationInput): Promise<AdoptionApplicationReceipt> {
    return apiRequest('/adoption-applications', { method: 'POST', body: JSON.stringify(input) });
  },

  listForAdmin(): Promise<AdminAdoptionApplication[]> {
    return apiListAll('/admin/adoption-applications');
  },

  updateStatus(id: string, status: AdoptionApiStatus): Promise<AdminAdoptionApplication> {
    return apiRequest(`/admin/adoption-applications/${id}/status`, {
      method: 'PATCH', body: JSON.stringify({ status }),
    });
  },
};
