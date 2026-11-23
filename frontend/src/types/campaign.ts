export interface CampaignDraft {
  title: string;
  description: string;
  raisedCents: number;
  goalCents: number;
  startsOn: string | null;
  endsOn: string | null;
  pixKey?: string;
  published: boolean;
}

export interface Campaign extends CampaignDraft {
  id: string;
  daysRemaining?: number;
}
