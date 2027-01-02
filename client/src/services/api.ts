import type {
  IndustryProfile,
  NewsPost,
  ProductCategory,
  ProductItem,
} from '../data/siteData';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function getMasterCatalogueUrl(): string {
  return apiUrl('/api/catalogues/master');
}

export function getDatasheetDownloadUrl(relativePath: string): string {
  return apiUrl(`/api/catalogues/datasheet?path=${encodeURIComponent(relativePath)}`);
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(apiUrl(path), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Request failed with status ${res.status}`);
    }
    return data as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

export interface HealthResponse {
  success: boolean;
  service: string;
  storage: string;
  dbConnected: boolean;
  emailConfigured: boolean;
}

export interface ContactPayload {
  name: string;
  company?: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface EnquiryPayload {
  productSlug?: string;
  productName?: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  location: string;
  materialGrade: string;
  finish?: string;
  connection?: string;
  sizes?: string;
  quantity: string;
  notes?: string;
}

export interface QualityRequestPayload {
  name: string;
  company?: string;
  email: string;
  phone: string;
  documentType: string;
  productReference?: string;
  notes?: string;
}

export interface SubmissionResult {
  success: boolean;
  message: string;
  data: {
    reference: string;
    emailStatus: string;
    whatsappDirectLink?: string;
  };
}

export const api = {
  getHealth: () => fetchJson<HealthResponse>('/api/health'),

  getCategories: () =>
    fetchJson<{ success: boolean; count: number; data: ProductCategory[] }>('/api/categories'),

  getIndustries: () =>
    fetchJson<{ success: boolean; count: number; data: IndustryProfile[] }>('/api/industries'),

  getProducts: (params?: { category?: string; industry?: string; search?: string; featured?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.industry && params.industry !== 'all') qs.set('industry', params.industry);
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    if (params?.featured) qs.set('featured', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; data: ProductItem[] }>(`/api/products${suffix}`);
  },

  getProductBySlug: (slug: string) =>
    fetchJson<{ success: boolean; data: ProductItem; related: ProductItem[] }>(
      `/api/products/${encodeURIComponent(slug)}`
    ),

  getNews: (params?: { category?: string; search?: string; sort?: 'newest' | 'oldest' }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    if (params?.sort) qs.set('sort', params.sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<{ success: boolean; count: number; data: NewsPost[] }>(`/api/news${suffix}`);
  },

  submitContact: (payload: ContactPayload) =>
    fetchJson<SubmissionResult>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitEnquiry: (payload: EnquiryPayload) =>
    fetchJson<SubmissionResult>('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitQualityRequest: (payload: QualityRequestPayload) =>
    fetchJson<SubmissionResult>('/api/quality-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
