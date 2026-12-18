import { apiClient } from './client';

/** Loads every page of a paginated list endpoint (the server returns 20 per page by default). */
export const fetchAllPages = async (path: string): Promise<any[]> => {
  const out: any[] = [];
  let next: string | null = `${path}${path.includes('?') ? '&' : '?'}limit=200`;
  for (let guard = 0; next && guard < 100; guard++) {
    const res: any = await apiClient.request<any>(next);
    if (Array.isArray(res)) return res;
    out.push(...(res?.results || []));
    next = res?.next || null;
  }
  return out;
};
