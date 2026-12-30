import type { ElementType } from 'react';
import {
  Coins,
  CircleDollarSign,
  DollarSign,
  Euro,
  Gem,
  PoundSterling,
  Banknote,
  Disc,
  Sparkles,
} from 'lucide-react';
import type { AssetType } from './supabase';

export type AssetCategory = 'gold' | 'currency' | 'metal' | 'cash';

export interface AssetMeta {
  type: AssetType;
  name: string;
  shortName: string;
  symbol: string;
  unit: string;
  category: AssetCategory;
  fractionDigits: number;
  chartColor: string;
  badgeBg: string;
  badgeColor: string;
  icon: ElementType;
  apiKeys: string[];
}

export const ASSET_META: Record<AssetType, AssetMeta> = {
  gold: {
    type: 'gold',
    name: 'Gram Altın',
    shortName: 'Gram Altın',
    symbol: 'GA',
    unit: 'gr',
    category: 'gold',
    fractionDigits: 2,
    chartColor: '#D4A024',
    badgeBg: 'rgba(212, 160, 36, 0.14)',
    badgeColor: '#B3800A',
    icon: Coins,
    apiKeys: ['GRA', 'GRAMALTIN'],
  },
  has_gold: {
    type: 'has_gold',
    name: 'Has Altın',
    shortName: 'Has Altın',
    symbol: 'HAS',
    unit: 'gr',
    category: 'gold',
    fractionDigits: 2,
    chartColor: '#E5B84B',
    badgeBg: 'rgba(229, 184, 75, 0.14)',
    badgeColor: '#A16F07',
    icon: Sparkles,
    apiKeys: ['HAS', 'GRAMHASALTIN'],
  },
  quarter_gold: {
    type: 'quarter_gold',
    name: 'Çeyrek Altın',
    shortName: 'Çeyrek',
    symbol: 'ÇEY',
    unit: 'adet',
    category: 'gold',
    fractionDigits: 0,
    chartColor: '#C98A16',
    badgeBg: 'rgba(201, 138, 22, 0.14)',
    badgeColor: '#A06909',
    icon: Disc,
    apiKeys: ['CEYREKALTIN'],
  },
  half_gold: {
    type: 'half_gold',
    name: 'Yarım Altın',
    shortName: 'Yarım',
    symbol: 'YAR',
    unit: 'adet',
    category: 'gold',
    fractionDigits: 0,
    chartColor: '#B97810',
    badgeBg: 'rgba(185, 120, 16, 0.14)',
    badgeColor: '#8F5906',
    icon: Disc,
    apiKeys: ['YARIMALTIN'],
  },
  full_gold: {
    type: 'full_gold',
    name: 'Tam Altın',
    shortName: 'Tam',
    symbol: 'TAM',
    unit: 'adet',
    category: 'gold',
    fractionDigits: 0,
    chartColor: '#A3650C',
    badgeBg: 'rgba(163, 101, 12, 0.14)',
    badgeColor: '#804B06',
    icon: Disc,
    apiKeys: ['TAMALTIN'],
  },
  cumhuriyet_gold: {
    type: 'cumhuriyet_gold',
    name: 'Cumhuriyet Altını',
    shortName: 'Cumhuriyet',
    symbol: 'CUM',
    unit: 'adet',
    category: 'gold',
    fractionDigits: 0,
    chartColor: '#8E550A',
    badgeBg: 'rgba(142, 85, 10, 0.14)',
    badgeColor: '#754305',
    icon: Coins,
    apiKeys: ['CUMHURIYETALTINI'],
  },
  ata_gold: {
    type: 'ata_gold',
    name: 'Ata Altın',
    shortName: 'Ata',
    symbol: 'ATA',
    unit: 'adet',
    category: 'gold',
    fractionDigits: 0,
    chartColor: '#C2922B',
    badgeBg: 'rgba(194, 146, 43, 0.14)',
    badgeColor: '#8C640F',
    icon: Coins,
    apiKeys: ['ATAALTIN'],
  },
  ayar_22_bilezik: {
    type: 'ayar_22_bilezik',
    name: '22 Ayar Bilezik',
    shortName: '22 Ayar',
    symbol: '22A',
    unit: 'gr',
    category: 'gold',
    fractionDigits: 2,
    chartColor: '#DFB14B',
    badgeBg: 'rgba(223, 177, 75, 0.14)',
    badgeColor: '#9C710C',
    icon: Coins,
    // Fixed: live Truncgil API uses key "YIA" with Name "22AYARBILEZIK"
    apiKeys: ['YIA', '22AYARBILEZIK'],
  },
  ayar_18_gold: {
    type: 'ayar_18_gold',
    name: '18 Ayar Altın',
    shortName: '18 Ayar',
    symbol: '18A',
    unit: 'gr',
    category: 'gold',
    fractionDigits: 2,
    chartColor: '#B58D3D',
    badgeBg: 'rgba(181, 141, 61, 0.14)',
    badgeColor: '#846321',
    icon: Coins,
    apiKeys: ['18AYARALTIN'],
  },
  ayar_14_gold: {
    type: 'ayar_14_gold',
    name: '14 Ayar Altın',
    shortName: '14 Ayar',
    symbol: '14A',
    unit: 'gr',
    category: 'gold',
    fractionDigits: 2,
    chartColor: '#9A783C',
    badgeBg: 'rgba(154, 120, 60, 0.14)',
    badgeColor: '#735726',
    icon: Coins,
    apiKeys: ['14AYARALTIN'],
  },
  gumus: {
    type: 'gumus',
    name: 'Gram Gümüş',
    shortName: 'Gümüş',
    symbol: 'GMS',
    unit: 'gr',
    category: 'metal',
    fractionDigits: 2,
    chartColor: '#8D95A0',
    badgeBg: 'rgba(141, 149, 160, 0.16)',
    badgeColor: '#5B6470',
    icon: Gem,
    apiKeys: ['GUMUS'],
  },
  usd: {
    type: 'usd',
    name: 'Amerikan Doları',
    shortName: 'Dolar',
    symbol: 'USD',
    unit: '$',
    category: 'currency',
    fractionDigits: 4,
    chartColor: '#1E8E5A',
    badgeBg: 'rgba(30, 142, 90, 0.13)',
    badgeColor: '#167047',
    icon: DollarSign,
    apiKeys: ['USD'],
  },
  eur: {
    type: 'eur',
    name: 'Euro',
    shortName: 'Euro',
    symbol: 'EUR',
    unit: '€',
    category: 'currency',
    fractionDigits: 4,
    chartColor: '#2563EB',
    badgeBg: 'rgba(37, 99, 235, 0.12)',
    badgeColor: '#1D4ED8',
    icon: Euro,
    apiKeys: ['EUR'],
  },
  gbp: {
    type: 'gbp',
    name: 'İngiliz Sterlini',
    shortName: 'Sterlin',
    symbol: 'GBP',
    unit: '£',
    category: 'currency',
    fractionDigits: 4,
    chartColor: '#6D28D9',
    badgeBg: 'rgba(109, 40, 217, 0.12)',
    badgeColor: '#5B21B6',
    icon: PoundSterling,
    apiKeys: ['GBP'],
  },
  chf: {
    type: 'chf',
    name: 'İsviçre Frangı',
    shortName: 'Frank',
    symbol: 'CHF',
    unit: 'CHF',
    category: 'currency',
    fractionDigits: 4,
    chartColor: '#DC2626',
    badgeBg: 'rgba(220, 38, 38, 0.11)',
    badgeColor: '#B91C1C',
    icon: CircleDollarSign,
    apiKeys: ['CHF'],
  },
  tl: {
    type: 'tl',
    name: 'Türk Lirası',
    shortName: 'TL',
    symbol: 'TRY',
    unit: '₺',
    category: 'cash',
    fractionDigits: 2,
    chartColor: '#64748B',
    badgeBg: 'rgba(100, 116, 139, 0.14)',
    badgeColor: '#475569',
    icon: Banknote,
    apiKeys: [],
  },
};

export const ASSET_ORDER: AssetType[] = [
  'gold',
  'quarter_gold',
  'half_gold',
  'full_gold',
  'cumhuriyet_gold',
  'ata_gold',
  'ayar_22_bilezik',
  'has_gold',
  'ayar_18_gold',
  'ayar_14_gold',
  'gumus',
  'usd',
  'eur',
  'gbp',
  'chf',
  'tl',
];

export const MARKET_ASSET_ORDER: AssetType[] = ASSET_ORDER.filter((t) => t !== 'tl');

export const PORTFOLIO_COLORS = [
  '#C98A16',
  '#15803D',
  '#2563EB',
  '#6D28D9',
  '#DC2626',
  '#0891B2',
  '#BE185D',
  '#64748B',
];

/**
 * Robust parser for both Turkish ("6.046,48") and US ("6,046.48") formatted numbers.
 */
export function parseLocaleNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') return 0;

  let cleaned = value.trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    // Whichever appears last is the decimal separator
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    // If multiple commas exist, they are thousands separators; otherwise decimal
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      cleaned = cleaned.replace(/,/g, '');
    } else {
      cleaned = cleaned.replace(',', '.');
    }
  } else if (hasDot) {
    // If multiple dots exist, treat them as thousands separators
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      cleaned = cleaned.replace(/\./g, '');
    }
  }

  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatTRY(value: number, fractionDigits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `₺${safe.toLocaleString('tr-TR', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`;
}

export function formatPrice(value: number, type: AssetType): string {
  const digits = ASSET_META[type]?.fractionDigits ?? 2;
  const minDigits = Math.min(2, digits === 0 ? 0 : 2);
  const maxDigits = Math.max(minDigits, digits);
  return `₺${(Number.isFinite(value) ? value : 0).toLocaleString('tr-TR', {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  })}`;
}

export function formatAmount(amount: number, type: AssetType): string {
  const meta = ASSET_META[type];
  const min = type === 'tl' ? 2 : 0;
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${safe.toLocaleString('tr-TR', {
    minimumFractionDigits: min,
    maximumFractionDigits: 4,
  })} ${meta?.unit ?? ''}`.trim();
}

export function formatDateSafe(dateStr?: string | null, withTime = false): string {
  if (!dateStr) return 'Bilinmiyor';
  // Avoid UTC-midnight-to-TRT shift for YYYY-MM-DD date-only strings
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const parsed = isDateOnly
    ? new Date(`${dateStr}T12:00:00`)
    : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 'Bilinmiyor';

  return parsed.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime && !isDateOnly ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function triggerHaptic(pattern: number | number[] = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    /* ignore */
  }
}

export function getTodayInputValue(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}
