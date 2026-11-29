export type HousingType = 'house' | 'apartment' | 'other';

export interface AdoptionApplicationInput {
  catId: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail?: string;
  city?: string;
  housingType?: HousingType;
  hasOtherAnimals?: boolean;
  adoptionReasons?: string;
  consentPrivacy: true;
}

export interface AdoptionApplicationReceipt {
  protocol: string;
  catId: string;
}
