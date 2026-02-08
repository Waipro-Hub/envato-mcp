import type { CacheEntry, EnvatoItem, EnvatoItemDetails, EnvatoPurchase, EnvatoDownload, EnvatoCollection } from './types.js';

const BASE_URL = 'https://api.envato.com';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const MAX_RETRIES = 3;
const RATE_LIMIT_WINDOW = 60_000; // 1 minute
const RATE_LIMIT_MAX = 120;

const cache = new Map<string, CacheEntry<unknown>>();
let requestTimestamps: number[] = [];

function getToken(): string {
  const token = process.env.ENVATO_TOKEN;
  if (!token) throw new Error('ENVATO_TOKEN not set');
  return token;
}

function getCached<T>(key: string): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (entry && entry.expires > Date.now()) return entry.data;
  if (entry) cache.delete(key);
  return null;
}

function setCache<T>(key: string, data: T): void {
  cache.set(key, { data, expires: Date.now() + CACHE_TTL });
}

async function rateLimitedFetch(url: string, headers: Record<string, string>): Promise<Response> {
  const now = Date.now();
  requestTimestamps = requestTimestamps.filter(t => t > now - RATE_LIMIT_WINDOW);

  if (requestTimestamps.length >= RATE_LIMIT_MAX) {
    const waitMs = requestTimestamps[0] + RATE_LIMIT_WINDOW - now;
    console.error(`[envato-mcp] Rate limit hit, waiting ${waitMs}ms`);
    await new Promise(r => setTimeout(r, waitMs));
  }

  requestTimestamps.push(Date.now());
  return fetch(url, { headers });
}

async function envatoFetch<T>(path: string): Promise<T> {
  const cacheKey = path;
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const headers = {
    'Authorization': `Bearer ${getToken()}`,
    'User-Agent': 'envato-mcp/1.0'
  };
  const url = `${BASE_URL}${path}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const res = await rateLimitedFetch(url, headers);

    if (res.ok) {
      const data = await res.json() as T;
      setCache(cacheKey, data);
      return data;
    }

    if (res.status === 429) {
      const wait = Math.pow(2, attempt) * 1000;
      console.error(`[envato-mcp] 429 rate limited, retry ${attempt}/${MAX_RETRIES} in ${wait}ms`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }

    if (res.status >= 500 && attempt < MAX_RETRIES) {
      const wait = Math.pow(2, attempt) * 1000;
      console.error(`[envato-mcp] ${res.status} server error, retry ${attempt}/${MAX_RETRIES}`);
      await new Promise(r => setTimeout(r, wait));
      continue;
    }

    const errText = await res.text().catch(() => 'Unknown error');
    throw new Error(`Envato API ${res.status}: ${errText}`);
  }

  throw new Error('Envato API: max retries exceeded');
}

// Format price from cents to string
function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export async function searchItems(query: string, site?: string, page = 1): Promise<EnvatoItem[]> {
  const params = new URLSearchParams({
    term: query,
    page: String(page),
    page_size: '20'
  });
  if (site) params.set('site', site);

  const data = await envatoFetch<{ matches: EnvatoItem[] }>(
    `/v1/discovery/search/search/item?${params}`
  );

  return (data.matches || []).map(item => ({
    ...item,
    price_display: formatPrice(item.price_cents || 0)
  })) as EnvatoItem[];
}

export async function getItemDetails(itemId: string): Promise<EnvatoItemDetails> {
  return envatoFetch<EnvatoItemDetails>(`/v3/market/catalog/item?id=${itemId}`);
}

export async function listPurchases(page = 1, filterBy?: string): Promise<EnvatoPurchase[]> {
  const params = new URLSearchParams({ page: String(page) });
  if (filterBy) params.set('filter_by', filterBy);

  const data = await envatoFetch<{ results: EnvatoPurchase[] } | EnvatoPurchase[]>(
    `/v3/market/buyer/list-purchases?${params}`
  );

  return Array.isArray(data) ? data : (data.results || []);
}

export async function downloadPurchase(itemId: string, purchaseCode: string): Promise<EnvatoDownload> {
  return envatoFetch<EnvatoDownload>(
    `/v3/market/buyer/download?item_id=${itemId}&purchase_code=${purchaseCode}&shorten_url=true`
  );
}

export async function getUserCollections(page = 1): Promise<EnvatoCollection[]> {
  const data = await envatoFetch<{ collections: EnvatoCollection[] } | EnvatoCollection[]>(
    `/v3/market/user/collections?page=${page}`
  );
  return Array.isArray(data) ? data : (data.collections || []);
}

export async function getCollectionItems(collectionId: string): Promise<EnvatoItem[]> {
  const data = await envatoFetch<{ items: EnvatoItem[] } | EnvatoItem[]>(
    `/v3/market/user/collection?id=${collectionId}`
  );
  return Array.isArray(data) ? data : (data.items || []);
}
