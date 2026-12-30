import { createContext, useContext, useState, useEffect, useCallback, ReactNode, useMemo } from 'react';
import type { AssetType } from '../lib/supabase';
import { ASSET_META, ASSET_ORDER, parseLocaleNumber } from '../lib/assets';

export interface PriceEntry {
  type: AssetType;
  symbol: string;
  name: string;
  buyingPrice: number;
  sellingPrice: number;
  changePercent: number;
}

interface PricesContextValue {
  prices: Record<AssetType, PriceEntry>;
  loading: boolean;
  refreshing: boolean;
  lastUpdated: Date | null;
  sourceStatus: 'live' | 'cached' | 'fallback';
  refreshPrices: () => Promise<boolean>;
}

const CACHE_KEY = 'kenz_cached_prices_v2';

// Reference fallback snapshot (used only if live API and cache are both unreachable)
const FALLBACK_RATES: Record<AssetType, [number, number, number]> = {
  gold: [6045.56, 6046.48, 0.9],
  has_gold: [6015.33, 6016.24, 0.9],
  quarter_gold: [9890, 10008, 0.14],
  half_gold: [19616, 20003, 0.14],
  full_gold: [39268, 39859, 0.14],
  cumhuriyet_gold: [40575, 40912, 0.12],
  ata_gold: [40575, 40912, 0.12],
  ayar_22_bilezik: [5529.55, 5730.75, 0.14],
  ayar_18_gold: [4190, 4905, 0],
  ayar_14_gold: [3314.03, 4476.58, 0.12],
  gumus: [70.81, 70.89, 1.93],
  usd: [51.6256, 51.6299, 0.28],
  eur: [55.3348, 55.3491, 0.4],
  gbp: [66.2281, 66.2773, 0.55],
  chf: [59.8974, 59.9233, 0.72],
  tl: [1, 1, 0],
};

function buildBasePrices(useFallbackValues = false): Record<AssetType, PriceEntry> {
  const map = {} as Record<AssetType, PriceEntry>;
  for (const type of ASSET_ORDER) {
    const meta = ASSET_META[type];
    const [buy, sell, chg] = useFallbackValues ? FALLBACK_RATES[type] : type === 'tl' ? [1, 1, 0] : [0, 0, 0];
    map[type] = {
      type,
      symbol: meta.symbol,
      name: meta.name,
      buyingPrice: buy,
      sellingPrice: sell,
      changePercent: chg,
    };
  }
  return map;
}

function loadCachedPrices(): { prices: Record<AssetType, PriceEntry>; updatedAt: Date | null } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.prices?.gold?.sellingPrice) return null;
    return {
      prices: { ...buildBasePrices(true), ...parsed.prices },
      updatedAt: parsed.updatedAt ? new Date(parsed.updatedAt) : null,
    };
  } catch {
    return null;
  }
}

const PricesContext = createContext<PricesContextValue | undefined>(undefined);

export function PricesProvider({ children }: { children: ReactNode }) {
  const initialCache = useMemo(() => loadCachedPrices(), []);
  const [prices, setPrices] = useState<Record<AssetType, PriceEntry>>(
    () => initialCache?.prices ?? buildBasePrices(true)
  );
  const [loading, setLoading] = useState(!initialCache);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(initialCache?.updatedAt ?? null);
  const [sourceStatus, setSourceStatus] = useState<'live' | 'cached' | 'fallback'>(
    initialCache ? 'cached' : 'fallback'
  );

  const fetchPrices = useCallback(async (isManual = false): Promise<boolean> => {
    if (isManual) setRefreshing(true);
    try {
      const [goldRes, currencyRes] = await Promise.allSettled([
        fetch('/api/gold', { cache: 'no-store' }),
        fetch('/api/currency', { cache: 'no-store' }),
      ]);

      const next = buildBasePrices(false);
      let updatedCount = 0;

      // Primary source: Truncgil (provides Buying, Selling AND daily Change % for metals + FX!)
      if (goldRes.status === 'fulfilled' && goldRes.value.ok) {
        const goldJson = await goldRes.value.json();
        const rates = goldJson?.Rates;
        if (rates && typeof rates === 'object') {
          for (const type of ASSET_ORDER) {
            if (type === 'tl') continue;
            const meta = ASSET_META[type];
            for (const apiKey of meta.apiKeys) {
              const item = rates[apiKey];
              if (!item) continue;
              const selling = parseLocaleNumber(item.Selling);
              const buying = parseLocaleNumber(item.Buying);
              const change = parseLocaleNumber(item.Change);
              if (selling > 0 || buying > 0) {
                next[type] = {
                  ...next[type],
                  buyingPrice: buying > 0 ? buying : selling,
                  sellingPrice: selling > 0 ? selling : buying,
                  changePercent: change,
                };
                updatedCount++;
                break;
              }
            }
          }
        }
      }

      // Secondary / fallback source for FX: Frankfurter
      if (currencyRes.status === 'fulfilled' && currencyRes.value.ok) {
        const currencyJson = await currencyRes.value.json();
        const fxRates = currencyJson?.rates;
        if (fxRates) {
          const fxKeys: Array<[AssetType, string]> = [
            ['usd', 'USD'],
            ['eur', 'EUR'],
            ['gbp', 'GBP'],
            ['chf', 'CHF'],
          ];
          for (const [assetType, fxCode] of fxKeys) {
            const rate = fxRates[fxCode];
            if (rate && rate > 0 && next[assetType].sellingPrice <= 0) {
              const tryPrice = 1 / rate;
              next[assetType] = {
                ...next[assetType],
                buyingPrice: tryPrice,
                sellingPrice: tryPrice,
              };
              updatedCount++;
            }
          }
        }
      }

      if (updatedCount > 0) {
        // Fill any missing asset from current prices instead of dropping to 0
        setPrices((prev) => {
          const merged = { ...prev };
          for (const type of ASSET_ORDER) {
            if (type === 'tl') {
              merged.tl = { ...next.tl, buyingPrice: 1, sellingPrice: 1, changePercent: 0 };
            } else if (next[type].sellingPrice > 0) {
              merged[type] = next[type];
            }
          }
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify({ prices: merged, updatedAt: new Date().toISOString() }));
          } catch {
            /* ignore storage quota */
          }
          return merged;
        });
        setLastUpdated(new Date());
        setSourceStatus('live');
        return true;
      }

      return false;
    } catch (err) {
      console.error('Fiyat güncelleme hatası:', err);
      return false;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices(false);
    const interval = window.setInterval(() => fetchPrices(false), 300_000);
    return () => window.clearInterval(interval);
  }, [fetchPrices]);

  const value = useMemo(
    () => ({
      prices,
      loading,
      refreshing,
      lastUpdated,
      sourceStatus,
      refreshPrices: () => fetchPrices(true),
    }),
    [prices, loading, refreshing, lastUpdated, sourceStatus, fetchPrices]
  );

  return <PricesContext.Provider value={value}>{children}</PricesContext.Provider>;
}

export function usePrices() {
  const ctx = useContext(PricesContext);
  if (!ctx) throw new Error('usePrices must be used within PricesProvider');
  return ctx;
}
