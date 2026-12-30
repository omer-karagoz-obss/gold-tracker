import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export type AssetType =
  | 'gold'
  | 'has_gold'
  | 'quarter_gold'
  | 'half_gold'
  | 'full_gold'
  | 'cumhuriyet_gold'
  | 'ata_gold'
  | 'ayar_22_bilezik'
  | 'ayar_18_gold'
  | 'ayar_14_gold'
  | 'gumus'
  | 'usd'
  | 'eur'
  | 'gbp'
  | 'chf'
  | 'tl';

export type Portfolio = {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  icon: string;
  color: string;
  created_at: string;
  updated_at: string;
};

export type Investment = {
  id: string;
  type: AssetType;
  amount: number;
  purchase_price: number;
  purchase_date: string;
  created_at: string;
  updated_at: string;
  user_id?: string;
  portfolio_id?: string | null;
};

export type Sale = {
  id: string;
  type: AssetType;
  amount: number;
  buy_price: number;
  sell_price: number;
  sold_at: string;
  purchase_date: string;
};

export type PortfolioHistoryPoint = {
  recorded_at: string;
  value: number;
};
