import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  FolderPlus,
  Plus,
  ChevronDown,
  Search,
  Pencil,
  Banknote,
  Trash2,
  Folder,
  Wallet,
} from 'lucide-react';
import type { Investment, Portfolio } from '../lib/supabase';
import { ASSET_META, formatTRY, formatAmount, formatDateSafe, triggerHaptic } from '../lib/assets';
import { useStore } from '../context/StoreContext';
import { usePrices } from '../context/PricesContext';
import { useToast } from '../context/ToastContext';
import { AssetBadge } from './AssetBadge';
import { SwipeableRow } from './SwipeableRow';
import { SegmentedControl } from './SegmentedControl';
import { EmptyState } from './EmptyState';
import { PortfolioFormSheet } from './PortfolioFormSheet';
import { ConfirmSheet } from './ConfirmSheet';

type SortKey = 'date' | 'value' | 'gain' | 'name';

const SORT_OPTIONS: Array<{ id: SortKey; label: string }> = [
  { id: 'date', label: 'Tarih' },
  { id: 'value', label: 'Değer' },
  { id: 'gain', label: 'Kâr' },
  { id: 'name', label: 'İsim' },
];

const COLLAPSED_KEY = 'kenz_collapsed_portfolios_v2';

interface PortfoliosViewProps {
  isBalanceVisible: boolean;
  onSelectInvestment: (investment: Investment) => void;
  onEditInvestment: (investment: Investment) => void;
  onSellInvestment: (investment: Investment) => void;
  onOpenAdd: (portfolioId?: string | null) => void;
}

export function PortfoliosView({
  isBalanceVisible,
  onSelectInvestment,
  onEditInvestment,
  onSellInvestment,
  onOpenAdd,
}: PortfoliosViewProps) {
  const {
    portfolios,
    investments,
    totalPortfolioValue,
    deleteInvestment,
    restoreInvestment,
    deletePortfolio,
  } = useStore();
  const { prices } = usePrices();
  const { showToast } = useToast();

  const [sortBy, setSortBy] = useState<SortKey>('date');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(COLLAPSED_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [portfolioSheetOpen, setPortfolioSheetOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(null);
  const [deletingPortfolio, setDeletingPortfolio] = useState<Portfolio | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(collapsed));
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  const toggleCollapse = useCallback((key: string) => {
    triggerHaptic(4);
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleDeleteInv = useCallback(
    async (inv: Investment) => {
      const meta = ASSET_META[inv.type];
      const { removed, error } = await deleteInvestment(inv.id);
      if (error) {
        showToast({ type: 'error', message: error });
        return;
      }
      if (removed) {
        triggerHaptic(10);
        showToast({
          type: 'info',
          message: `${meta.name} silindi.`,
          actionLabel: 'Geri Al',
          onAction: () => {
            restoreInvestment(removed);
            showToast({ type: 'success', message: `${meta.name} geri yüklendi.` });
          },
        });
      }
    },
    [deleteInvestment, restoreInvestment, showToast]
  );

  const handleConfirmDeletePortfolio = useCallback(async () => {
    if (!deletingPortfolio) return;
    const targetName = deletingPortfolio.name;
    const res = await deletePortfolio(deletingPortfolio.id);
    if (res.error) {
      showToast({ type: 'error', message: res.error });
    } else {
      triggerHaptic(10);
      showToast({ type: 'success', message: `"${targetName}" listesi silindi.` });
    }
  }, [deletingPortfolio, deletePortfolio, showToast]);

  const sections = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');

    const matches = (inv: Investment) => {
      if (!q) return true;
      const meta = ASSET_META[inv.type];
      return (
        meta.name.toLocaleLowerCase('tr-TR').includes(q) ||
        meta.symbol.toLocaleLowerCase('tr-TR').includes(q)
      );
    };

    const sortFn = (a: Investment, b: Investment) => {
      const valA = a.amount * (prices[a.type]?.sellingPrice ?? 0);
      const valB = b.amount * (prices[b.type]?.sellingPrice ?? 0);
      const gainA = valA - a.amount * a.purchase_price;
      const gainB = valB - b.amount * b.purchase_price;

      if (sortBy === 'value') return valB - valA;
      if (sortBy === 'gain') return gainB - gainA;
      if (sortBy === 'name') {
        return ASSET_META[a.type].name.localeCompare(ASSET_META[b.type].name, 'tr-TR');
      }
      return new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime();
    };

    const groupMap = new Map<string, { portfolio: Portfolio | null; items: Investment[]; total: number }>();

    for (const pf of portfolios) {
      groupMap.set(pf.id, { portfolio: pf, items: [], total: 0 });
    }

    for (const inv of investments) {
      if (!matches(inv)) continue;
      const key = inv.portfolio_id && groupMap.has(inv.portfolio_id) ? inv.portfolio_id : 'uncategorized';
      if (!groupMap.has(key)) {
        groupMap.set(key, { portfolio: null, items: [], total: 0 });
      }
      const group = groupMap.get(key)!;
      group.items.push(inv);
      group.total += inv.amount * (prices[inv.type]?.sellingPrice ?? 0);
    }

    const nonEmpty: Array<{ key: string; portfolio: Portfolio | null; items: Investment[]; total: number }> = [];
    const empty: Portfolio[] = [];

    for (const [key, data] of groupMap.entries()) {
      if (data.items.length > 0) {
        data.items.sort(sortFn);
        nonEmpty.push({ key, ...data });
      } else if (data.portfolio && !q) {
        empty.push(data.portfolio);
      }
    }

    nonEmpty.sort((a, b) => b.total - a.total);
    return { nonEmpty, empty };
  }, [portfolios, investments, prices, sortBy, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 pt-2">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight text-ink-primary">
            Varlıklar
          </h1>
          <p className="text-[14px] font-medium text-ink-secondary tabular-nums mt-0.5">
            Toplam: {isBalanceVisible ? formatTRY(totalPortfolioValue) : '₺••••••'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              setEditingPortfolio(null);
              setPortfolioSheetOpen(true);
            }}
            aria-label="Yeni liste oluştur"
            className="pressable-sm h-10 w-10 rounded-full surface-card flex items-center justify-center text-ink-primary hover-surface"
          >
            <FolderPlus className="h-[19px] w-[19px]" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onOpenAdd(null);
            }}
            aria-label="Varlık ekle"
            className="pressable-sm h-10 px-3.5 rounded-full bg-bullion text-bullion-ink inline-flex items-center gap-1.5 text-[13.5px] font-semibold hover-accent"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Ekle
          </button>
        </div>
      </header>

      {investments.length > 0 && (
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-tertiary pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Varlıklarımda ara..."
              aria-label="Varlıklarda ara"
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-surface border border-hairline text-ink-primary placeholder:text-ink-tertiary focus:border-bullion focus:outline-none transition-colors shadow-card"
            />
          </div>

          <SegmentedControl
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={(next) => {
              triggerHaptic(5);
              setSortBy(next);
            }}
            layoutId="kenz-holdings-sort"
            size="sm"
            className="w-full"
          />
        </div>
      )}

      {/* Portfolio Groups */}
      {sections.nonEmpty.length === 0 && sections.empty.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={searchQuery ? 'Sonuç bulunamadı' : 'Henüz varlık yok'}
          description={
            searchQuery
              ? 'Arama kriterinizi değiştirip tekrar deneyin.'
              : 'Altın, gümüş veya döviz birikimlerinizi ekleyerek portföyünüzü oluşturun.'
          }
          action={
            searchQuery
              ? undefined
              : {
                  label: 'İlk Varlığı Ekle',
                  onClick: () => onOpenAdd(null),
                }
          }
        />
      ) : (
        <div className="space-y-5">
          {sections.nonEmpty.map(({ key, portfolio, items, total }) => {
            const isCollapsed = Boolean(collapsed[key]);
            const name = portfolio ? portfolio.name : 'Kategorisiz';
            const color = portfolio ? portfolio.color : '#8E8E93';

            return (
              <section key={key} className="space-y-2.5">
                {/* Group Header */}
                <div className="flex items-center justify-between gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => toggleCollapse(key)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left pressable-sm"
                  >
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-[16px] font-bold tracking-[-0.015em] text-ink-primary truncate">
                          {name}
                        </h2>
                        <span className="text-[12px] font-medium text-ink-tertiary tabular-nums">
                          ({items.length})
                        </span>
                      </div>
                      {portfolio?.description && (
                        <p className="text-[12px] text-ink-tertiary truncate">{portfolio.description}</p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[14px] font-semibold text-ink-primary tabular-nums mr-1">
                      {isBalanceVisible ? formatTRY(total) : '₺••••'}
                    </span>

                    {portfolio && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPortfolio(portfolio);
                          setPortfolioSheetOpen(true);
                        }}
                        aria-label={`${portfolio.name} listesini düzenle`}
                        className="pressable-sm h-7 w-7 rounded-full hover-surface flex items-center justify-center text-ink-tertiary"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleCollapse(key)}
                      aria-label={isCollapsed ? 'Listeyi aç' : 'Listeyi daralt'}
                      className="pressable-sm h-7 w-7 rounded-full hover-surface flex items-center justify-center text-ink-secondary"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Inset Grouped Rows */}
                {!isCollapsed && (
                  <div className="surface-card rounded-[24px] overflow-hidden divide-y divide-hairline">
                    {items.map((inv) => {
                      const meta = ASSET_META[inv.type];
                      const currentPrice = prices[inv.type]?.sellingPrice ?? 0;
                      const currentValue = inv.amount * currentPrice;
                      const costValue = inv.amount * inv.purchase_price;
                      const gain = currentValue - costValue;
                      const gainPct = costValue > 0 ? (gain / costValue) * 100 : 0;
                      const positive = gain >= 0;

                      return (
                        <SwipeableRow
                          key={inv.id}
                          onEdit={() => onEditInvestment(inv)}
                          onSell={() => onSellInvestment(inv)}
                          onDelete={() => handleDeleteInv(inv)}
                          onClick={() => onSelectInvestment(inv)}
                        >
                          <div className="px-4 py-3.5 flex items-center justify-between gap-3 group hover-surface transition-colors">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <AssetBadge type={inv.type} size="md" />
                              <div className="min-w-0">
                                <p className="text-[15px] font-semibold text-ink-primary truncate">
                                  {meta.name}
                                </p>
                                <p className="text-[12.5px] text-ink-secondary tabular-nums mt-0.5 truncate">
                                  {formatAmount(inv.amount, inv.type)} · {formatDateSafe(inv.purchase_date)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <p className="text-[15px] font-semibold text-ink-primary tabular-nums">
                                  {isBalanceVisible ? formatTRY(currentValue) : '₺••••'}
                                </p>
                                <p
                                  className={`text-[12px] font-semibold tabular-nums mt-0.5 ${
                                    positive ? 'text-gain' : 'text-loss'
                                  }`}
                                >
                                  {isBalanceVisible
                                    ? `${positive ? '+' : '−'}${formatTRY(Math.abs(gain))} (${
                                        positive ? '+' : '−'
                                      }%${Math.abs(gainPct).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`
                                    : '••••'}
                                </p>
                              </div>

                              {/* Desktop-only subtle quick actions (hidden on touch) */}
                              <div className="hidden sm:flex items-center gap-0.5 pl-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  data-row-control="true"
                                  aria-label="Sat"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSellInvestment(inv);
                                  }}
                                  className="pressable-sm h-7 w-7 rounded-lg hover-surface flex items-center justify-center text-gain"
                                >
                                  <Banknote className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  data-row-control="true"
                                  aria-label="Düzenle"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditInvestment(inv);
                                  }}
                                  className="pressable-sm h-7 w-7 rounded-lg hover-surface flex items-center justify-center text-ink-secondary"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  data-row-control="true"
                                  aria-label="Sil"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteInv(inv);
                                  }}
                                  className="pressable-sm h-7 w-7 rounded-lg hover-surface flex items-center justify-center text-loss"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </SwipeableRow>
                      );
                    })}
                  </div>
                )}

                <p className="text-[11px] text-ink-tertiary px-2 sm:hidden">
                  Düzenle, sat veya sil için satırı sola kaydırın.
                </p>
              </section>
            );
          })}

          {/* Empty Portfolios */}
          {sections.empty.length > 0 && (
            <section className="space-y-2.5 pt-2">
              <h3 className="text-[13px] font-semibold text-ink-secondary px-1">Boş Listeler</h3>
              <div className="surface-card rounded-2xl divide-y divide-hairline overflow-hidden">
                {sections.empty.map((pf) => (
                  <div
                    key={pf.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${pf.color}20`, color: pf.color }}
                      >
                        <Folder className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-semibold text-ink-primary truncate">{pf.name}</p>
                        <p className="text-[12px] text-ink-tertiary truncate">
                          {pf.description || 'Henüz varlık eklenmedi'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenAdd(pf.id)}
                        className="pressable-sm h-8 w-8 rounded-lg hover-surface flex items-center justify-center text-bullion"
                        aria-label={`${pf.name} listesine varlık ekle`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPortfolio(pf);
                          setPortfolioSheetOpen(true);
                        }}
                        className="pressable-sm h-8 w-8 rounded-lg hover-surface flex items-center justify-center text-ink-secondary"
                        aria-label={`${pf.name} listesini düzenle`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingPortfolio(pf)}
                        className="pressable-sm h-8 w-8 rounded-lg hover-surface flex items-center justify-center text-loss"
                        aria-label={`${pf.name} listesini sil`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <PortfolioFormSheet
        isOpen={portfolioSheetOpen}
        onClose={() => setPortfolioSheetOpen(false)}
        editingPortfolio={editingPortfolio}
      />

      <ConfirmSheet
        isOpen={Boolean(deletingPortfolio)}
        onClose={() => setDeletingPortfolio(null)}
        onConfirm={handleConfirmDeletePortfolio}
        title="Listeyi Sil"
        message={
          deletingPortfolio
            ? `"${deletingPortfolio.name}" listesini silmek istediğinizden emin misiniz?`
            : ''
        }
        confirmLabel="Listeyi Sil"
      />
    </div>
  );
}
