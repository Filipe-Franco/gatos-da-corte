import { GuideArticle, GuideCategory } from '../types/guide';
import { ApiError, apiListAll, apiRequest } from './apiClient';

interface ApiCategory { id: string; name: string; slug: string; position: number; published: boolean }
interface ApiArticle { id: string; categoryId: string; title: string; slug: string; summary: string | null; body: string; referencesText: string | null; published: boolean }

const categoryFromApi = (item: ApiCategory): GuideCategory => ({ ...item });
const articleFromApi = (item: ApiArticle): GuideArticle => ({
  id: item.id, categoryId: item.categoryId, title: item.title, slug: item.slug,
  summary: item.summary ?? '', body: item.body, referencesText: item.referencesText ?? '', published: item.published,
});

export function guideSlug(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function get<T, U>(path: string, convert: (item: T) => U): Promise<U | undefined> {
  try { return convert(await apiRequest<T>(path)); }
  catch (error) { if (error instanceof ApiError && error.status === 404) return undefined; throw error; }
}

function articleToApi(input: Omit<GuideArticle, 'id'>) {
  return {
    categoryId: input.categoryId, title: input.title.trim(), slug: input.slug || guideSlug(input.title),
    summary: input.summary.trim() || null, body: input.body.trim(),
    referencesText: input.referencesText?.trim() || null, published: input.published ?? false,
  };
}

export const guideRepository = {
  async listCategories(): Promise<GuideCategory[]> {
    return (await apiListAll<ApiCategory>('/guide/categories')).map(categoryFromApi);
  },
  async listCategoriesForAdmin(): Promise<GuideCategory[]> {
    return (await apiListAll<ApiCategory>('/admin/guide/categories')).map(categoryFromApi);
  },
  async listArticles(): Promise<GuideArticle[]> {
    return (await apiListAll<ApiArticle>('/guide/articles')).map(articleFromApi);
  },
  async listArticlesForAdmin(): Promise<GuideArticle[]> {
    return (await apiListAll<ApiArticle>('/admin/guide/articles')).map(articleFromApi);
  },
  getArticleById(id: string): Promise<GuideArticle | undefined> {
    return get(`/guide/articles/${id}`, articleFromApi);
  },
  getArticleForAdminById(id: string): Promise<GuideArticle | undefined> {
    return get(`/admin/guide/articles/${id}`, articleFromApi);
  },
  getCategoryById(id: string): Promise<GuideCategory | undefined> {
    return get(`/admin/guide/categories/${id}`, categoryFromApi);
  },
  async createArticle(input: Omit<GuideArticle, 'id'>): Promise<GuideArticle> {
    return articleFromApi(await apiRequest<ApiArticle>('/admin/guide/articles', { method: 'POST', body: JSON.stringify(articleToApi(input)) }));
  },
  async updateArticle(id: string, input: Omit<GuideArticle, 'id'>): Promise<GuideArticle> {
    return articleFromApi(await apiRequest<ApiArticle>(`/admin/guide/articles/${id}`, { method: 'PATCH', body: JSON.stringify(articleToApi(input)) }));
  },
  async removeArticle(id: string): Promise<void> {
    await apiRequest<void>(`/admin/guide/articles/${id}`, { method: 'DELETE' });
  },
  async createCategory(name: string, options: Pick<GuideCategory, 'slug' | 'position' | 'published'> = {}): Promise<GuideCategory> {
    return categoryFromApi(await apiRequest<ApiCategory>('/admin/guide/categories', {
      method: 'POST', body: JSON.stringify({ name: name.trim(), slug: options.slug || guideSlug(name), position: options.position ?? 0, published: options.published ?? false }),
    }));
  },
  async updateCategory(id: string, name: string, options: Pick<GuideCategory, 'slug' | 'position' | 'published'> = {}): Promise<GuideCategory> {
    return categoryFromApi(await apiRequest<ApiCategory>(`/admin/guide/categories/${id}`, {
      method: 'PATCH', body: JSON.stringify({ name: name.trim(), ...options }),
    }));
  },
  async removeCategory(id: string): Promise<void> {
    await apiRequest<void>(`/admin/guide/categories/${id}`, { method: 'DELETE' });
  },
};
