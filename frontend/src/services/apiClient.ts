const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');
let adminToken: string | null = null;

export function setAdminToken(token: string | null): void { adminToken = token; }
export function apiAssetUrl(path: string): string {
  return path.startsWith('/api/v1/media/cats/') ? `${API_BASE_URL.replace(/\/api\/v1$/, '')}${path}` : path;
}
export function apiImageSource(path: string, published: boolean) {
  if (!published && path.startsWith('/api/v1/media/cats/') && adminToken) {
    return { uri: `${API_BASE_URL}/admin/media/cats/${path.split('/').pop()}`, headers: { Authorization: `Bearer ${adminToken}` } };
  }
  return { uri: apiAssetUrl(path) };
}

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(path.startsWith('/admin/') && adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    throw new ApiError(response.status, `A API retornou ${response.status} em ${path}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

interface ApiPage<T> {
  items: T[];
  total: number;
}

export async function apiListAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  while (true) {
    const separator = path.includes('?') ? '&' : '?';
    const page = await apiRequest<ApiPage<T>>(`${path}${separator}limit=100&offset=${items.length}`);
    items.push(...page.items);
    if (!page.items.length || items.length >= page.total) return items;
  }
}
