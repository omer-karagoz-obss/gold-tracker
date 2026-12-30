import { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { TrendingUp, TrendingDown, PieChart as PieChartIcon, CircleUser } from 'lucide-react';
import type { AssetType, PortfolioHistoryPoint } from '../lib/supabase';
import { ASSET_META, formatTRY, formatAmount, formatPrice, triggerHaptic } from '../lib/assets';
import { useStore } from '../context/StoreContext';
import { usePrices } from '../context/PricesContext';
import { SegmentedControl } from './SegmentedControl';
import { AssetBadge } from './AssetBadge';
import { EmptyState } from './EmptyState';

type TimeRange = '1G' | '1H' | '1A' | '1Y' | 'Tümü';

const RANGE_OPTIONS: Array<{ id: TimeRange; label: string }> = [
  { id: '1G', label: '1G' },
  { id: '1H', label: '1H' },
  { id: '1A', label: '1A' },
  { id: '1Y', label: '1Y' },
  { id: 'Tümü', label: 'Tümü' },
];

interface InsightsViewProps {
  isBalanceVisible: boolean;
  onOpenProfile: () => void;
  onOpenAdd: () => void;
}

export function InsightsView({ isBalanceVisible, onOpenProfile, onOpenAdd }: InsightsViewProps) {
  const { investments, totalPortfolioValue, totalRealizedGain, fetchHistory } = useStore();
  const { prices } = usePrices();

  const [range, setRange] = useState<TimeRange>('1A');
  const [history, setHistory] = useState<PortfolioHistoryPoint[]>([]);
  const [loadingChart, setLoadingChart] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingChart(true);
    fetchHistory(range).then((points) => {
      if (!active) return;
      setHistory(points);
      setLoadingChart(false);
    });
    return () => {
      active = false;
    };
  }, [range, fetchHistory]);

  const chartData = useMemo(() => {
    const formatted = history.map((pt) => {
      const d = new Date(pt.recorded_at);
      const label =
        range === '1G'
          ? d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          : d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
      return { time: label, value: Number(pt.value.toFixed(2)) };
    });
    if (totalPortfolioValue > 0) {
      formatted.push({ time: 'Şimdi', value: Number(totalPortfolioValue.toFixed(2)) });
    }
    return formatted;
  }, [history, range, totalPortfolioValue]);

  const yDomain = useMemo<[number, number]>(() => {
    if (chartData.length < 2) return [0, Math.max(100, totalPortfolioValue * 1.1)];
    const values = chartData.map((d) => d.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const delta = max - min;
    const pad = delta === 0 ? Math.max(50, min * 0.02) : delta * 0.12;
    return [Math.max(0, min - pad), max + pad];
  }, [chartData, totalPortfolioValue]);

  const startValue = chartData[0]?.value ?? totalPortfolioValue;
  const endValue = chartData[chartData.length - 1]?.value ?? totalPortfolioValue;
  const periodChange = endValue - startValue;
  const periodChangePct = startValue > 0 ? (periodChange / startValue) * 100 : 0;
  const periodPositive = periodChange >= 0;

  const breakdown = useMemo(() => {
    const map = new Map<
      AssetType,
      { type: AssetType; amount: number; cost: number; value: number; color: string }
    >();
    for (const inv of investments) {
      const unitPrice = prices[inv.type]?.sellingPrice ?? 0;
      const existing = map.get(inv.type) ?? {
        type: inv.type,
        amount: 0,
        cost: 0,
        value: 0,
        color: ASSET_META[inv.type].chartColor,
      };
      existing.amount += inv.amount;
      existing.cost += inv.amount * inv.purchase_price;
      existing.value += inv.amount * unitPrice;
      map.set(inv.type, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [investments, prices]);

  const pieData = useMemo(
    () =>
      breakdown
        .filter((item) => item.value > 0)
        .map((item) => ({
          name: ASSET_META[item.type].name,
          value: item.value,
          color: item.color,
        })),
    [breakdown]
  );

  const AreaTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value?: number }>; label?: string }) => {
    if (!active || !payload?.length) return null;
    const val = Number(payload[0].value ?? 0);
    return (
      <div className="rounded-xl px-3 py-2 bg-surface/95 backdrop-blur-lg border border-hairline shadow-float text-left">
        <p className="text-[11px] font-medium text-ink-secondary">{label}</p>
        <p className="text-[14px] font-bold text-ink-primary tabular-nums">
          {isBalanceVisible ? formatTRY(val) : '₺••••••'}
        </p>
      </div>
    );
  };

  const PieTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ name?: string; value?: number }> }) => {
    if (!active || !payload?.length) return null;
    const item = payload[0];
    return (
      <div className="rounded-xl px-3 py-2 bg-surface/95 backdrop-blur-lg border border-hairline shadow-float">
        <p className="text-[11px] font-medium text-ink-secondary">{item.name}</p>
        <p className="text-[14px] font-bold text-ink-primary tabular-nums">
          {isBalanceVisible ? formatTRY(Number(item.value ?? 0)) : '₺••••••'}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-[28px] font-bold tracking-[-0.025em] text-ink-primary">Analiz</h1>
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Profil ve ayarlar"
          className="pressable-sm h-9 w-9 rounded-full surface-card flex items-center justify-center text-ink-primary hover-surface"
        >
          <CircleUser className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </header>

      {investments.length === 0 ? (
        <EmptyState
          icon={PieChartIcon}
          title="Henüz analiz verisi yok"
          description="İlk varlığınızı eklediğinizde performans grafiğiniz ve portföy dağılımınız burada oluşur."
          action={{ label: 'Varlık Ekle', onClick: onOpenAdd }}
        />
      ) : (
        <>
          {/* Performance Chart Card */}
          <section className="surface-card rounded-[28px] p-5 space-y-4">
            <div>
              <p className="text-[13px] font-medium text-ink-secondary">Toplam Varlık Değeri</p>
              <p className="text-[30px] font-bold tracking-[-0.03em] text-ink-primary tabular-nums mt-1">
                {isBalanceVisible ? formatTRY(endValue) : '₺••••••'}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1 text-[13px] font-semibold tabular-nums ${
                    periodPositive ? 'text-gain' : 'text-loss'
                  }`}
                >
                  {periodPositive ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : (
                    <TrendingDown className="h-4 w-4" />
                  )}
                  {isBalanceVisible
                    ? `${periodPositive ? '+' : '−'}${formatTRY(Math.abs(periodChange))} (${
                        periodPositive ? '+' : '−'
                      }%${Math.abs(periodChangePct).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
                    : '••••••'}
                </span>
                <span className="text-[12px] text-ink-tertiary">
                  Realize K/Z:{' '}
                  <span className={totalRealizedGain >= 0 ? 'text-gain font-semibold' : 'text-loss font-semibold'}>
                    {isBalanceVisible
                      ? `${totalRealizedGain >= 0 ? '+' : '−'}${formatTRY(Math.abs(totalRealizedGain))}`
                      : '••••'}
                  </span>
                </span>
              </div>
            </div>

            <div className="h-52 w-full">
              {loadingChart ? (
                <div className="h-full w-full rounded-2xl bg-surface-muted animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="kenzGoldGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={periodPositive ? '#D4A024' : '#C8232C'}
                          stopOpacity={0.32}
                        />
                        <stop
                          offset="100%"
                          stopColor={periodPositive ? '#D4A024' : '#C8232C'}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: 'var(--ink-tertiary)' }}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={24}
                    />
                    <YAxis domain={yDomain} hide />
                    <Tooltip
                      content={<AreaTooltip />}
                      cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '3 3' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={periodPositive ? '#C98A16' : '#C8232C'}
                      strokeWidth={2.4}
                      fill="url(#kenzGoldGrad)"
                      isAnimationActive
                      animationDuration={450}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            <SegmentedControl
              options={RANGE_OPTIONS}
              value={range}
              onChange={(next) => {
                triggerHaptic(5);
                setRange(next);
              }}
              layoutId="kenz-insight-range"
              size="sm"
              className="w-full"
            />
          </section>

          {/* Allocation Donut */}
          <section className="surface-card rounded-[28px] p-5 space-y-4">
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink-primary">
              Portföy Dağılımı
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-5 items-center">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<PieTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5">
                {breakdown.map((item) => {
                  const pct = totalPortfolioValue > 0 ? (item.value / totalPortfolioValue) * 100 : 0;
                  return (
                    <div key={item.type} className="space-y-1">
                      <div className="flex items-center justify-between text-[13.5px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-medium text-ink-primary truncate">
                            {ASSET_META[item.type].name}
                          </span>
                        </div>
                        <span className="font-semibold text-ink-secondary tabular-nums ml-2">
                          %{pct.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.max(2, pct))}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Asset Breakdown with Average Cost */}
          <section className="space-y-2.5">
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink-primary px-1">
              Varlık Özeti
            </h2>
            <div className="surface-card rounded-[24px] overflow-hidden divide-y divide-hairline">
              {breakdown.map((item) => {
                const avgCost = item.amount > 0 ? item.cost / item.amount : 0;
                const gain = item.value - item.cost;
                const gainPct = item.cost > 0 ? (gain / item.cost) * 100 : 0;
                const positive = gain >= 0;

                return (
                  <div key={item.type} className="px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AssetBadge type={item.type} size="md" />
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-semibold text-ink-primary truncate">
                          {ASSET_META[item.type].name}
                        </p>
                        <p className="text-[12px] text-ink-secondary tabular-nums mt-0.5 truncate">
                          {isBalanceVisible ? formatAmount(item.amount, item.type) : '••••'} · Ort.{' '}
                          {formatPrice(avgCost, item.type)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[14.5px] font-semibold text-ink-primary tabular-nums">
                        {isBalanceVisible ? formatTRY(item.value) : '₺••••'}
                      </p>
                      <p
                        className={`text-[12px] font-semibold tabular-nums mt-0.5 ${
                          positive ? 'text-gain' : 'text-loss'
                        }`}
                      >
                        {isBalanceVisible
                          ? `${positive ? '+' : '−'}%${Math.abs(gainPct).toFixed(2)}`
                          : '••••'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
