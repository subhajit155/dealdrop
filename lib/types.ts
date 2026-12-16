export interface Product {
  id: string;
  user_id: string;
  url: string;
  name: string;
  current_price: number;
  target_price: number | null;
  currency: string;
  image_url: string | null;
  last_checked_at: string;
  created_at: string;
  updated_at: string;
}

export interface PriceHistoryPoint {
  id: string;
  product_id: string;
  price: number;
  currency: string;
  checked_at: string;
}

export interface PriceAlert {
  id: string;
  user_id: string;
  product_id: string;
  old_price: number;
  new_price: number;
  currency: string;
  is_read: boolean;
  created_at: string;
  products?: {
    name: string;
    url: string;
    image_url: string | null;
  } | null;
}

export interface ScrapedProduct {
  productName: string;
  currentPrice: number;
  currencyCode: string;
  productImageUrl: string | null;
}
