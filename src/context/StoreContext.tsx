import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  supabase,
  isSupabaseConfigured,
  type Portfolio,
  type Investment,
  type Sale,
  type PortfolioHistoryPoint,
} from '../lib/supabase';
import { usePrices } from './PricesContext';
import { getTodayInputValue } from '../lib/assets';

const DEMO_STORAGE_KEY = 'kenz_local_store_v2';
const DEMO_USER_ID = 'local-demo-user';

interface LocalStoreData {
  portfolios: Portfolio[];
  investments: Investment[];
  sales: Sale[];
}

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function daysAgoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().split('T')[0];
}

function createDemoData(): LocalStoreData {
  const now = new Date().toISOString();
  const p1 = 'demo-portfolio-main';
  const p2 = 'demo-portfolio-fx';

  return {
    portfolios: [
      {
        id: p1,
        user_id: DEMO_USER_ID,
        name: 'Uzun Vadeli Altın',
        description: 'Fiziki altın ve bilezik birikimi',
        icon: 'folder',
        color: '#C98A16',
        created_at: daysAgoISO(120),
        updated_at: now,
      },
      {
        id: p2,
        user_id: DEMO_USER_ID,
        name: 'Likit Döviz',
        description: 'Kısa vadeli döviz ve gümüş sepeti',
        icon: 'folder',
        color: '#15803D',
        created_at: daysAgoISO(90),
        updated_at: now,
      },
    ],
    investments: [
      {
        id: 'demo-inv-1',
        user_id: DEMO_USER_ID,
        portfolio_id: p1,
        type: 'gold',
        amount: 24.5,
        purchase_price: 4920.0,
        purchase_date: daysAgoISO(95),
        created_at: daysAgoISO(95),
        updated_at: daysAgoISO(95),
      },
      {
        id: 'demo-inv-2',
        user_id: DEMO_USER_ID,
        portfolio_id: p1,
        type: 'quarter_gold',
        amount: 6,
        purchase_price: 8340.0,
        purchase_date: daysAgoISO(62),
        created_at: daysAgoISO(62),
        updated_at: daysAgoISO(62),
      },
      {
        id: 'demo-inv-3',
        user_id: DEMO_USER_ID,
        portfolio_id: p1,
        type: 'ayar_22_bilezik',
        amount: 12,
        purchase_price: 5110.0,
        purchase_date: daysAgoISO(40),
        created_at: daysAgoISO(40),
        updated_at: daysAgoISO(40),
      },
      {
        id: 'demo-inv-4',
        user_id: DEMO_USER_ID,
        portfolio_id: p2,
        type: 'usd',
        amount: 1450,
        purchase_price: 46.85,
        purchase_date: daysAgoISO(55),
        created_at: daysAgoISO(55),
        updated_at: daysAgoISO(55),
      },
      {
        id: 'demo-inv-5',
        user_id: DEMO_USER_ID,
        portfolio_id: p2,
        type: 'eur',
        amount: 620,
        purchase_price: 56.1,
        purchase_date: daysAgoISO(24),
        created_at: daysAgoISO(24),
        updated_at: daysAgoISO(24),
      },
      {
        id: 'demo-inv-6',
        user_id: DEMO_USER_ID,
        portfolio_id: p2,
        type: 'gumus',
        amount: 180,
        purchase_price: 58.4,
        purchase_date: daysAgoISO(18),
        created_at: daysAgoISO(18),
        updated_at: daysAgoISO(18),
      },
    ],
    sales: [
      {
        id: 'demo-sale-1',
        type: 'gold',
        amount: 5,
        buy_price: 4210.0,
        sell_price: 5680.0,
        purchase_date: daysAgoDate(180),
        sold_at: daysAgoDate(28),
      },
      {
        id: 'demo-sale-2',
        type: 'usd',
        amount: 400,
        buy_price: 44.2,
        sell_price: 50.95,
        purchase_date: daysAgoDate(140),
        sold_at: daysAgoDate(11),
      },
    ],
  };
}

function loadLocalStore(): LocalStoreData {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.investments) && Array.isArray(parsed.portfolios) && Array.isArray(parsed.sales)) {
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  const seeded = createDemoData();
  saveLocalStore(seeded);
  return seeded;
}

function saveLocalStore(data: LocalStoreData) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface StoreContextValue {
  mode: 'supabase' | 'local';
  session: Session | null;
  user: User | null;
  authLoading: boolean;
  dataLoading: boolean;
  portfolios: Portfolio[];
  investments: Investment[];
  sales: Sale[];
  totalPortfolioValue: number;
  totalInvestedValue: number;
  totalUnrealizedGain: number;
  totalUnrealizedGainPercent: number;
  totalRealizedGain: number;
  addInvestment: (
    payload: Omit<Investment, 'id' | 'created_at' | 'updated_at' | 'user_id'>
  ) => Promise<{ data: Investment | null; error: string | null }>;
  updateInvestment: (
    id: string,
    updates: Partial<Pick<Investment, 'type' | 'amount' | 'purchase_price' | 'purchase_date' | 'portfolio_id'>>
  ) => Promise<{ error: string | null }>;
  restoreInvestment: (inv: Investment) => Promise<void>;
  deleteInvestment: (id: string) => Promise<{ removed: Investment | null; error: string | null }>;
  sellInvestment: (
    id: string,
    sellPrice: number,
    amountToSell: number,
    saleDate?: string
  ) => Promise<{ error: string | null }>;
  deleteSale: (id: string) => Promise<{ removed: Sale | null; error: string | null }>;
  restoreSale: (sale: Sale) => Promise<void>;
  addPortfolio: (
    payload: Omit<Portfolio, 'id' | 'created_at' | 'updated_at' | 'user_id'>
  ) => Promise<{ data: Portfolio | null; error: string | null }>;
  updatePortfolio: (id: string, updates: Partial<Pick<Portfolio, 'name' | 'description' | 'color' | 'icon'>>) => Promise<{ error: string | null }>;
  deletePortfolio: (id: string) => Promise<{ error: string | null }>;
  fetchHistory: (range: '1G' | '1H' | '1A' | '1Y' | 'Tümü') => Promise<PortfolioHistoryPoint[]>;
  exportBackup: () => string;
  importBackup: (jsonString: string) => { ok: boolean; error?: string };
  resetDemoData: () => void;
  signOut: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: ReactNode }) {
  const mode: 'supabase' | 'local' = isSupabaseConfigured && supabase ? 'supabase' : 'local';
  const { prices } = usePrices();

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(mode === 'supabase');
  const [dataLoading, setDataLoading] = useState(mode === 'supabase');

  const [portfolios, setPortfolios] = useState<Portfolio[]>(() =>
    mode === 'local' ? loadLocalStore().portfolios : []
  );
  const [investments, setInvestments] = useState<Investment[]>(() =>
    mode === 'local' ? loadLocalStore().investments : []
  );
  const [sales, setSales] = useState<Sale[]>(() =>
    mode === 'local' ? loadLocalStore().sales : []
  );

  // Sync local mode changes
  useEffect(() => {
    if (mode === 'local') {
      saveLocalStore({ portfolios, investments, sales });
    }
  }, [mode, portfolios, investments, sales]);

  // Supabase Auth listener
  useEffect(() => {
    if (mode !== 'supabase' || !supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [mode]);

  const user = session?.user ?? null;

  // Fetch Supabase data when signed in
  useEffect(() => {
    if (mode !== 'supabase' || !supabase) return;
    if (!user) {
      setPortfolios([]);
      setInvestments([]);
      setSales([]);
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    setDataLoading(true);

    Promise.all([
      supabase.from('portfolios').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
      supabase.from('investments').select('*').eq('user_id', user.id).order('purchase_date', { ascending: false }),
      supabase.from('sales').select('*').eq('user_id', user.id).order('sold_at', { ascending: false }),
    ])
      .then(([pRes, iRes, sRes]) => {
        if (cancelled) return;
        setPortfolios((pRes.data as Portfolio[]) || []);
        setInvestments((iRes.data as Investment[]) || []);
        setSales((sRes.data as Sale[]) || []);
      })
      .catch((err) => {
        console.error('Supabase veri yükleme hatası:', err);
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, user]);

  // Derived totals
  const totalPortfolioValue = useMemo(
    () =>
      investments.reduce((sum, inv) => {
        const currentPrice = prices[inv.type]?.sellingPrice ?? 0;
        return sum + inv.amount * currentPrice;
      }, 0),
    [investments, prices]
  );

  const totalInvestedValue = useMemo(
    () => investments.reduce((sum, inv) => sum + inv.amount * inv.purchase_price, 0),
    [investments]
  );

  const totalUnrealizedGain = totalPortfolioValue - totalInvestedValue;
  const totalUnrealizedGainPercent =
    totalInvestedValue > 0 ? (totalUnrealizedGain / totalInvestedValue) * 100 : 0;

  const totalRealizedGain = useMemo(
    () => sales.reduce((sum, s) => sum + s.amount * (s.sell_price - s.buy_price), 0),
    [sales]
  );

  // CRUD: Investments
  const addInvestment = useCallback(
    async (payload: Omit<Investment, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => {
      const now = new Date().toISOString();
      if (mode === 'local') {
        const record: Investment = {
          ...payload,
          id: makeId('inv'),
          user_id: DEMO_USER_ID,
          created_at: now,
          updated_at: now,
        };
        setInvestments((prev) => [record, ...prev]);
        return { data: record, error: null };
      }

      if (!supabase || !user) return { data: null, error: 'Oturum açmanız gerekiyor.' };
      const { data, error } = await supabase
        .from('investments')
        .insert([{ ...payload, user_id: user.id }])
        .select()
        .single();
      if (error) return { data: null, error: error.message };
      if (data) setInvestments((prev) => [data as Investment, ...prev]);
      return { data: data as Investment, error: null };
    },
    [mode, user]
  );

  const updateInvestment = useCallback(
    async (
      id: string,
      updates: Partial<Pick<Investment, 'type' | 'amount' | 'purchase_price' | 'purchase_date' | 'portfolio_id'>>
    ) => {
      const now = new Date().toISOString();
      if (mode === 'local') {
        setInvestments((prev) =>
          prev.map((inv) => (inv.id === id ? { ...inv, ...updates, updated_at: now } : inv))
        );
        return { error: null };
      }

      if (!supabase || !user) return { error: 'Oturum açmanız gerekiyor.' };
      const { error } = await supabase
        .from('investments')
        .update({ ...updates, updated_at: now })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) return { error: error.message };
      setInvestments((prev) =>
        prev.map((inv) => (inv.id === id ? { ...inv, ...updates, updated_at: now } : inv))
      );
      return { error: null };
    },
    [mode, user]
  );

  const deleteInvestment = useCallback(
    async (id: string) => {
      const target = investments.find((inv) => inv.id === id) ?? null;
      if (!target) return { removed: null, error: 'Varlık bulunamadı.' };

      if (mode === 'local') {
        setInvestments((prev) => prev.filter((inv) => inv.id !== id));
        return { removed: target, error: null };
      }

      if (!supabase || !user) return { removed: null, error: 'Oturum açmanız gerekiyor.' };
      const { error } = await supabase.from('investments').delete().eq('id', id).eq('user_id', user.id);
      if (error) return { removed: null, error: error.message };
      setInvestments((prev) => prev.filter((inv) => inv.id !== id));
      return { removed: target, error: null };
    },
    [mode, user, investments]
  );

  const restoreInvestment = useCallback(
    async (inv: Investment) => {
      if (mode === 'local') {
        setInvestments((prev) => (prev.some((i) => i.id === inv.id) ? prev : [inv, ...prev]));
        return;
      }
      if (!supabase || !user) return;
      const { data, error } = await supabase
        .from('investments')
        .insert([{ ...inv, user_id: user.id }])
        .select()
        .single();
      if (!error && data) {
        setInvestments((prev) => [data as Investment, ...prev]);
      }
    },
    [mode, user]
  );

  const sellInvestment = useCallback(
    async (id: string, sellPrice: number, amountToSell: number, saleDate = getTodayInputValue()) => {
      const target = investments.find((inv) => inv.id === id);
      if (!target) return { error: 'Varlık bulunamadı.' };
      if (!Number.isFinite(amountToSell) || amountToSell <= 0) return { error: 'Geçerli bir miktar girin.' };
      if (amountToSell > target.amount + 1e-9) return { error: 'Mevcut miktardan fazlasını satamazsınız.' };
      if (!Number.isFinite(sellPrice) || sellPrice <= 0) return { error: 'Geçerli bir satış fiyatı girin.' };

      const remaining = Math.max(0, target.amount - amountToSell);
      const isFullSale = remaining < 1e-7;

      const saleRecord: Sale = {
        id: makeId('sale'),
        type: target.type,
        amount: amountToSell,
        buy_price: target.purchase_price,
        sell_price: sellPrice,
        sold_at: saleDate,
        purchase_date: target.purchase_date,
      };

      if (mode === 'local') {
        setSales((prev) => [saleRecord, ...prev]);
        if (isFullSale) {
          setInvestments((prev) => prev.filter((inv) => inv.id !== id));
        } else {
          setInvestments((prev) =>
            prev.map((inv) =>
              inv.id === id ? { ...inv, amount: remaining, updated_at: new Date().toISOString() } : inv
            )
          );
        }
        return { error: null };
      }

      if (!supabase || !user) return { error: 'Oturum açmanız gerekiyor.' };

      // Insert sale, then update/delete investment; roll back sale on failure
      const { data: insertedSale, error: saleError } = await supabase
        .from('sales')
        .insert([
          {
            user_id: user.id,
            type: target.type,
            amount: amountToSell,
            buy_price: target.purchase_price,
            sell_price: sellPrice,
            sold_at: saleDate,
            purchase_date: target.purchase_date,
          },
        ])
        .select()
        .single();

      if (saleError) return { error: saleError.message };

      if (isFullSale) {
        const { error: delError } = await supabase
          .from('investments')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
        if (delError) {
          if (insertedSale?.id) {
            await supabase.from('sales').delete().eq('id', insertedSale.id).eq('user_id', user.id);
          }
          return { error: delError.message };
        }
        setInvestments((prev) => prev.filter((inv) => inv.id !== id));
      } else {
        const { error: updError } = await supabase
          .from('investments')
          .update({ amount: remaining, updated_at: new Date().toISOString() })
          .eq('id', id)
          .eq('user_id', user.id);
        if (updError) {
          if (insertedSale?.id) {
            await supabase.from('sales').delete().eq('id', insertedSale.id).eq('user_id', user.id);
          }
          return { error: updError.message };
        }
        setInvestments((prev) =>
          prev.map((inv) => (inv.id === id ? { ...inv, amount: remaining } : inv))
        );
      }

      if (insertedSale) {
        setSales((prev) => [insertedSale as Sale, ...prev]);
      }
      return { error: null };
    },
    [mode, user, investments]
  );

  const deleteSale = useCallback(
    async (id: string) => {
      const target = sales.find((s) => s.id === id) ?? null;
      if (!target) return { removed: null, error: 'Satış kaydı bulunamadı.' };

      if (mode === 'local') {
        setSales((prev) => prev.filter((s) => s.id !== id));
        return { removed: target, error: null };
      }

      if (!supabase || !user) return { removed: null, error: 'Oturum açmanız gerekiyor.' };
      const { error } = await supabase.from('sales').delete().eq('id', id).eq('user_id', user.id);
      if (error) return { removed: null, error: error.message };
      setSales((prev) => prev.filter((s) => s.id !== id));
      return { removed: target, error: null };
    },
    [mode, user, sales]
  );

  const restoreSale = useCallback(
    async (sale: Sale) => {
      if (mode === 'local') {
        setSales((prev) => (prev.some((s) => s.id === sale.id) ? prev : [sale, ...prev]));
        return;
      }
      if (!supabase || !user) return;
      const { data, error } = await supabase
        .from('sales')
        .insert([{ ...sale, user_id: user.id }])
        .select()
        .single();
      if (!error && data) {
        setSales((prev) => [data as Sale, ...prev]);
      }
    },
    [mode, user]
  );

  // CRUD: Portfolios
  const addPortfolio = useCallback(
    async (payload: Omit<Portfolio, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => {
      const now = new Date().toISOString();
      if (mode === 'local') {
        const record: Portfolio = {
          ...payload,
          id: makeId('pf'),
          user_id: DEMO_USER_ID,
          created_at: now,
          updated_at: now,
        };
        setPortfolios((prev) => [...prev, record]);
        return { data: record, error: null };
      }

      if (!supabase || !user) return { data: null, error: 'Oturum açmanız gerekiyor.' };
      const { data, error } = await supabase
        .from('portfolios')
        .insert([{ ...payload, user_id: user.id }])
        .select()
        .single();
      if (error) return { data: null, error: error.message };
      if (data) setPortfolios((prev) => [...prev, data as Portfolio]);
      return { data: data as Portfolio, error: null };
    },
    [mode, user]
  );

  const updatePortfolio = useCallback(
    async (
      id: string,
      updates: Partial<Pick<Portfolio, 'name' | 'description' | 'color' | 'icon'>>
    ) => {
      const now = new Date().toISOString();
      if (mode === 'local') {
        setPortfolios((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...updates, updated_at: now } : p))
        );
        return { error: null };
      }

      if (!supabase || !user) return { error: 'Oturum açmanız gerekiyor.' };
      const { error } = await supabase
        .from('portfolios')
        .update({ ...updates, updated_at: now })
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) return { error: error.message };
      setPortfolios((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates, updated_at: now } : p)));
      return { error: null };
    },
    [mode, user]
  );

  const deletePortfolio = useCallback(
    async (id: string) => {
      if (mode === 'local') {
        setPortfolios((prev) => prev.filter((p) => p.id !== id));
        // Unassign any investments inside deleted portfolio safely
        setInvestments((prev) =>
          prev.map((inv) => (inv.portfolio_id === id ? { ...inv, portfolio_id: null } : inv))
        );
        return { error: null };
      }

      if (!supabase || !user) return { error: 'Oturum açmanız gerekiyor.' };
      const { error } = await supabase.from('portfolios').delete().eq('id', id).eq('user_id', user.id);
      if (error) return { error: error.message };
      setPortfolios((prev) => prev.filter((p) => p.id !== id));
      setInvestments((prev) =>
        prev.map((inv) => (inv.portfolio_id === id ? { ...inv, portfolio_id: null } : inv))
      );
      return { error: null };
    },
    [mode, user]
  );

  // Portfolio history for Insights chart
  const fetchHistory = useCallback(
    async (range: '1G' | '1H' | '1A' | '1Y' | 'Tümü'): Promise<PortfolioHistoryPoint[]> => {
      if (mode === 'supabase' && supabase && user) {
        try {
          const now = new Date();
          let query = supabase
            .from('portfolio_history')
            .select('recorded_at, value')
            .order('recorded_at', { ascending: true });

          const start = new Date(now);
          if (range === '1G') {
            start.setHours(start.getHours() - 24);
          } else if (range === '1H') {
            start.setDate(start.getDate() - 7);
          } else if (range === '1A') {
            start.setMonth(start.getMonth() - 1);
          } else if (range === '1Y') {
            start.setFullYear(start.getFullYear() - 1);
          }
          if (range !== 'Tümü') {
            query = query.gte('recorded_at', start.toISOString());
          }

          const { data, error } = await query;
          if (!error && data && data.length > 0) {
            return data as PortfolioHistoryPoint[];
          }
        } catch (err) {
          console.error('Geçmiş veri hatası:', err);
        }
      }

      // Deterministic, purchase-date-grounded estimate curve for Local Mode or empty Supabase history
      if (investments.length === 0 || totalPortfolioValue <= 0) return [];

      const now = Date.now();
      const dayMs = 86_400_000;
      const pointsCount = range === '1G' ? 12 : range === '1H' ? 7 : range === '1A' ? 15 : range === '1Y' ? 12 : 16;
      const spanDays = range === '1G' ? 1 : range === '1H' ? 7 : range === '1A' ? 30 : range === '1Y' ? 365 : 180;

      const points: PortfolioHistoryPoint[] = [];
      for (let i = pointsCount; i >= 1; i--) {
        const t = i / pointsCount;
        const pointTime = now - t * spanDays * dayMs;
        // Interpolate invested cost basis -> current value smoothly with mild realistic market ripple
        let estValue = 0;
        for (const inv of investments) {
          const invTime = new Date(inv.purchase_date).getTime();
          if (Number.isFinite(invTime) && invTime > pointTime + dayMs && range !== '1G') continue;
          const currentPrice = prices[inv.type]?.sellingPrice ?? inv.purchase_price;
          const progress = Math.max(0, Math.min(1, 1 - t));
          const base = inv.purchase_price + (currentPrice - inv.purchase_price) * Math.pow(progress, 0.85);
          const seed = inv.id.charCodeAt(inv.id.length - 1) || 7;
          const ripple = 1 + Math.sin(t * 7.5 + seed) * 0.008 + Math.cos(t * 14 + seed * 0.4) * 0.004;
          estValue += inv.amount * (range === '1G' ? currentPrice * (0.996 + (1 - t) * 0.004 + Math.sin(t * 9) * 0.002) : base * ripple);
        }
        if (estValue > 0) {
          points.push({
            recorded_at: new Date(pointTime).toISOString(),
            value: Number(estValue.toFixed(2)),
          });
        }
      }
      return points;
    },
    [mode, user, investments, prices, totalPortfolioValue]
  );

  const exportBackup = useCallback(() => {
    return JSON.stringify(
      {
        app: 'Kenz',
        version: 2,
        exportedAt: new Date().toISOString(),
        portfolios,
        investments,
        sales,
      },
      null,
      2
    );
  }, [portfolios, investments, sales]);

  const importBackup = useCallback(
    (jsonString: string) => {
      try {
        const parsed = JSON.parse(jsonString);
        if (!Array.isArray(parsed.investments) || !Array.isArray(parsed.portfolios)) {
          return { ok: false, error: 'Geçersiz yedek dosya formatı.' };
        }
        setPortfolios(parsed.portfolios);
        setInvestments(parsed.investments);
        setSales(Array.isArray(parsed.sales) ? parsed.sales : []);
        return { ok: true };
      } catch {
        return { ok: false, error: 'JSON dosyası okunamadı.' };
      }
    },
    []
  );

  const resetDemoData = useCallback(() => {
    if (mode !== 'local') return;
    const seeded = createDemoData();
    setPortfolios(seeded.portfolios);
    setInvestments(seeded.investments);
    setSales(seeded.sales);
    saveLocalStore(seeded);
  }, [mode]);

  const signOut = useCallback(async () => {
    if (mode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    }
  }, [mode]);

  const value = useMemo<StoreContextValue>(
    () => ({
      mode,
      session,
      user,
      authLoading,
      dataLoading,
      portfolios,
      investments,
      sales,
      totalPortfolioValue,
      totalInvestedValue,
      totalUnrealizedGain,
      totalUnrealizedGainPercent,
      totalRealizedGain,
      addInvestment,
      updateInvestment,
      restoreInvestment,
      deleteInvestment,
      sellInvestment,
      deleteSale,
      restoreSale,
      addPortfolio,
      updatePortfolio,
      deletePortfolio,
      fetchHistory,
      exportBackup,
      importBackup,
      resetDemoData,
      signOut,
    }),
    [
      mode,
      session,
      user,
      authLoading,
      dataLoading,
      portfolios,
      investments,
      sales,
      totalPortfolioValue,
      totalInvestedValue,
      totalUnrealizedGain,
      totalUnrealizedGainPercent,
      totalRealizedGain,
      addInvestment,
      updateInvestment,
      restoreInvestment,
      deleteInvestment,
      sellInvestment,
      deleteSale,
      restoreSale,
      addPortfolio,
      updatePortfolio,
      deletePortfolio,
      fetchHistory,
      exportBackup,
      importBackup,
      resetDemoData,
      signOut,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
