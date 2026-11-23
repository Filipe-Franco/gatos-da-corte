export interface GuideCategory {
  id: string;
  name: string;
  slug?: string;
  position?: number;
  published?: boolean;
}

export interface GuideArticle {
  id: string;
  categoryId: string;
  title: string;
  summary: string;
  body: string;
  slug?: string;
  referencesText?: string;
  published?: boolean;
}
