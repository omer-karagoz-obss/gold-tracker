import { useState, useMemo } from 'react';
import {
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
  TrendingDown,
  CircleUser,
  ArrowUpRight,
} from 'lucide-react';
import type { AssetType } from '../lib/supabase';
import { ASSET_META, MARKET_ASSET_ORDER, formatTRY, formatPrice, triggerHaptic } from '../lib/assets';
import { usePrices } from '../context/PricesContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { AssetBadge } from './AssetBadge';
import { SegmentedControl } from './SegmentedControl';
import { MarketListSkeleton } from './Skeleton';

type MarketFilter = 'all' | 'gold' | 'currency' | 'metal';

const FILTER_OPTIONS: Array<{ id: MarketFilter; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'gold', label: 'Altın' },
  { id: 'currency', label: 'Döviz' },
  { id: 'metal', label: 'Gümüş' },
];

interface MarketsViewProps {
  isBalanceVisible: boolean;
  onToggleBalance: () => void;
  onOpenAdd: (type?: AssetType) => void;
  onOpenInsights: () => void;
  onOpenProfile: () => void;
}

export function MarketsView({
  isBalanceVisible,
  onToggleBalance,
  onOpenAdd,
  onOpenInsights,
  onOpenProfile,
}: MarketsViewProps) {
  const { prices, loading, refreshing, lastUpdated, sourceStatus, refreshPrices } = usePrices();
  const {
    mode,
    totalPortfolioValue,
    totalInvestedValue,
    totalUnrealizedGain,
    totalUnrealizedGainPercent,
  } = useStore();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<MarketFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return MARKET_ASSET_ORDER.filter((type) => {
      const price = prices[type];
      if (!price || price.sellingPrice <= 0) return false;
      const meta = ASSET_META[type];
      if (filter !== 'all' && meta.category !== filter) return false;
      if (q) {
        return (
          meta.name.toLocaleLowerCase('tr-TR').includes(q) ||
          meta.symbol.toLocaleLowerCase('tr-TR').includes(q)
        );
      }
      return true;
    });
  }, [prices, filter, searchQuery]);

  const handleRefresh = async () => {
    triggerHaptic(6);
    const ok = await refreshPrices();
    showToast({
      type: ok ? 'success' : 'error',
      message: ok ? 'Canlı fiyatlar güncellendi.' : 'Fiyat sunucusuna şu an ulaşılamıyor.',
    });
  };

  const isPositive = totalUnrealizedGain >= 0;
  const statusText =
    sourceStatus === 'live'
      ? 'Canlı'
      : sourceStatus === 'cached'
        ? 'Önbellek'
        : 'Referans';

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <header className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl hero-treasury flex items-center justify-center shrink-0">
            <svg viewBox="0 0 64 64" className="h-5 w-5" fill="none" aria-hidden="true">
              <path
                d="M14 44L22 20H42L50 44H14Z"
                fill="#E7BF62"
                stroke="#F6DC93"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold tracking-[-0.025em] leading-none text-ink-primary">
              Kenz
            </h1>
            {mode === 'local' && (
              <p className="text-[11px] font-medium text-ink-secondary mt-1 truncate">
                Yerel Mod · Örnek portföy
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Fiyatları yenile"
            className="pressable-sm h-9 px-3 rounded-full surface-card inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-secondary hover-surface"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                sourceStatus === 'live' ? 'bg-gain' : 'bg-bullion'
              }`}
            />
            <span className="tabular-nums">
              {statusText}
              {lastUpdated
                ? ` · ${lastUpdated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </span>
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-bullion' : ''}`} />
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Profil ve ayarlar"
            className="pressable-sm h-9 w-9 rounded-full surface-card flex items-center justify-center text-ink-primary hover-surface"
          >
            <CircleUser className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      {/* Treasury Total Value Card (distinct matte obsidian + antique gold) */}
      <section className="hero-treasury rounded-[28px] p-5 sm:p-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 h-52 w-52 rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle, #E7BF62 0%, rgba(231,191,98,0) 70%)',
          }}
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <p className="text-[13.5px] font-medium" style={{ color: 'var(--hero-ink-muted)' }}>
              Toplam Portföy Değeri
            </p>
            <p className="mt-1.5 text-[34px] sm:text-[38px] font-bold tracking-[-0.03em] leading-[1.08] tabular-nums">
              {isBalanceVisible ? formatTRY(totalPortfolioValue) : '₺••••••'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              onToggleBalance();
            }}
            aria-label={isBalanceVisible ? 'Bakiyeyi gizle' : 'Bakiyeyi göster'}
            className="pressable-sm h-9 w-9 rounded-full flex items-center justify-center transition-colors shrink-0"
            style={{
              backgroundColor: 'rgba(255,255,255,0.1)',
              color: 'var(--hero-ink)',
            }}
          >
            {isBalanceVisible ? <Eye className="h-[18px] w-[18px]" /> : <EyeOff className="h-[18px] w-[18px]" />}
          </button>
        </div>

        <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold tabular-nums"
              style={{
                backgroundColor: isPositive ? 'rgba(52, 211, 153, 0.16)' : 'rgba(248, 113, 113, 0.18)',
                color: isPositive ? '#6EE7B7' : '#FCA5A5',
              }}
            >
              {isPositive ? (
                <TrendingUp className="h-3.5 w-3.5" strokeWidth={2.3} />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" strokeWidth={2.3} />
              )}
              {isBalanceVisible ? (
                <span>
                  {isPositive ? '+' : '−'}
                  {formatTRY(Math.abs(totalUnrealizedGain))} ({isPositive ? '+' : '−'}%
                  {Math.abs(totalUnrealizedGainPercent).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                </span>
              ) : (
                <span>••••••</span>
              )}
            </div>
            <p className="text-[12px] tabular-nums pl-0.5" style={{ color: 'var(--hero-ink-muted)' }}>
              Maliyet: {isBalanceVisible ? formatTRY(totalInvestedValue) : '₺••••••'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenInsights}
              className="pressable-sm h-10 px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1"
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                color: 'var(--hero-ink)',
              }}
            >
              Analiz
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onOpenAdd();
              }}
              className="pressable-sm h-10 px-4 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--hero-accent)',
                color: '#15120A',
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
              Ekle
            </button>
          </div>
        </div>
      </section>

      {/* Markets Section */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-ink-primary">Piyasalar</h2>
          <span className="text-[12px] text-ink-tertiary">Eklemek için dokunun</span>
        </div>

        {/* Search + Filter */}
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-tertiary pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Altın, çeyrek, dolar, gümüş..."
              aria-label="Piyasalarda ara"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-surface border border-hairline text-ink-primary placeholder:text-ink-tertiary focus:border-bullion focus:outline-none transition-colors shadow-card"
            />
          </div>

          <SegmentedControl
            options={FILTER_OPTIONS}
            value={filter}
            onChange={(next) => {
              triggerHaptic(5);
              setFilter(next);
            }}
            layoutId="kenz-market-filter"
            size="sm"
            className="w-full"
          />
        </div>

        {/* Grouped Market List */}
        {loading ? (
          <MarketListSkeleton rows={8} />
        ) : filteredAssets.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center">
            <p className="text-[15px] font-medium text-ink-secondary">Aramanızla eşleşen kur bulunamadı.</p>
          </div>
        ) : (
          <div className="surface-card rounded-[24px] overflow-hidden">
            {/* Column Header */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-hairline text-[11.5px] font-semibold text-ink-tertiary">
              <span className="flex-1 min-w-0">Varlık</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="w-[74px] text-right">Alış</span>
                <span className="w-[74px] text-right">Satış</span>
              </div>
            </div>

            <div className="divide-y divide-hairline">
              {filteredAssets.map((type) => {
                const meta = ASSET_META[type];
                const price = prices[type];
                const up = price.changePercent >= 0;
                const flat = Math.abs(price.changePercent) < 0.005;

                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      triggerHaptic(5);
                      onOpenAdd(type);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover-surface active:bg-surface-muted transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <AssetBadge type={type} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-ink-primary truncate leading-snug">
                          {meta.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] font-medium text-ink-tertiary">{meta.symbol}</span>
                          {!flat && (
                            <span
                              className={`text-[11px] font-semibold px-1.5 py-px rounded-md tabular-nums ${
                                up ? 'text-gain bg-gain-soft' : 'text-loss bg-loss-soft'
                              }`}
                            >
                              {up ? '+' : '−'}%
                              {Math.abs(price.changePercent).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <p className="w-[74px] text-right text-[13px] font-medium text-ink-secondary tabular-nums whitespace-nowrap">
                        {formatPrice(price.buyingPrice, type)}
                      </p>
                      <p className="w-[74px] text-right text-[13.5px] font-semibold text-ink-primary tabular-nums whitespace-nowrap">
                        {formatPrice(price.sellingPrice, type)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
