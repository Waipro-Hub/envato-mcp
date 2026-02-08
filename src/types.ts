// Envato API response types

export interface EnvatoItem {
  id: number;
  name: string;
  url: string;
  site: string;
  category: string;
  tags: string[];
  price_cents: number;
  rating: number;
  sales: number;
  author_username: string;
  thumbnail_url: string;
  live_preview_url: string | null;
}

export interface EnvatoItemDetails extends EnvatoItem {
  description: string;
  description_html: string;
  classification: string;
  number_of_sales: number;
  rating_count: number;
  author_url: string;
  thumbnails: Record<string, string>;
  previews: Record<string, unknown>;
  attributes: Record<string, unknown>[];
  published_at: string;
  updated_at: string;
  trending: boolean;
}

export interface EnvatoPurchase {
  id: number;
  item_name: string;
  item_id: number;
  purchased_at: string;
  license: string;
  supported_until: string | null;
  support_amount: string;
  buyer: string;
  code: string;
  download_url: string;
}

export interface EnvatoDownload {
  download_url: string;
  wordpress_theme_metadata?: Record<string, unknown>;
  wordpress_plugin_metadata?: Record<string, unknown>;
}

export interface EnvatoCollection {
  id: number;
  name: string;
  description: string;
  private: boolean;
  created_at: string;
  item_count: number;
}

// Cache entry with TTL
export interface CacheEntry<T> {
  data: T;
  expires: number;
}
