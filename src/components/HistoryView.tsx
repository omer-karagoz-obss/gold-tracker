import { useMemo, useCallback } from 'react';
import { History as HistoryIcon, TrendingUp, TrendingDown, ChevronRight, Trash2 } from 'lucide-react';
import type { Sale } from '../lib/supabase';
import { ASSET_META, formatTRY, formatAmount, formatDateSafe, triggerHaptic } from '../lib/assets';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { AssetBadge } from './AssetBadge';
import { SwipeableRow } from './SwipeableRow';
import { EmptyState } from './EmptyState';

interface HistoryViewProps {
  isBalanceVisible: boolean;
  onSelectSale: (sale: Sale) => void;
}

export function HistoryView({ isBalanceVisible, onSelectSale }: HistoryViewProps) {
  const { sales, totalRealizedGain, deleteSale, restoreSale } = useStore();
  const { showToast } = useToast();

  const totalVolume = useMemo(
    () => sales.reduce((sum, s) => sum + s.amount * s.sell_price, 0),
    [sales]
  );

  const handleDeleteSale = useCallback(
    async (sale: Sale) => {
      const meta = ASSET_META[sale.type];
      const { removed, error } = await deleteSale(sale.id);
      if (error) {
        showToast({ type: 'error', message: error });
        return;
      }
      if (removed) {
        triggerHaptic(10);
        showToast({
          type: 'info',
          message: `${meta.name} satış kaydı silindi.`,
          actionLabel: 'Geri Al',
          onAction: () => {
            restoreSale(removed);
            showToast({ type: 'success', message: 'Satış kaydı geri yüklendi.' });
          },
        });
      }
    },
    [deleteSale, restoreSale, showToast]
  );

  return (
    <div className="space-y-5">
      <header className="pt-2">
        <h1 className="text-[28px] font-bold tracking-[-0.025em] text-ink-primary">Satışlar</h1>
        <p className="text-[14px] text-ink-secondary mt-0.5">Gerçekleşen işlem geçmişiniz</p>
      </header>

      {sales.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="Henüz satış kaydı yok"
          description="Bir varlığı sattığınızda gerçekleşen kâr/zarar ve işlem detayları burada listelenir."
        />
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-3">
            <div className="surface-card rounded-2xl p-4">
              <p className="text-[12.5px] font-medium text-ink-secondary">Toplam Satış Hacmi</p>
              <p className="text-[20px] font-bold tracking-[-0.02em] text-ink-primary tabular-nums mt-1">
                {isBalanceVisible ? formatTRY(totalVolume) : '₺••••••'}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-4">
              <p className="text-[12.5px] font-medium text-ink-secondary">Gerçekleşen K/Z</p>
              <p
                className={`text-[20px] font-bold tracking-[-0.02em] tabular-nums mt-1 ${
                  totalRealizedGain >= 0 ? 'text-gain' : 'text-loss'
                }`}
              >
                {isBalanceVisible
                  ? `${totalRealizedGain >= 0 ? '+' : '−'}${formatTRY(Math.abs(totalRealizedGain))}`
                  : '₺••••••'}
              </p>
            </div>
          </div>

          {/* Sales List */}
          <div className="surface-card rounded-[24px] overflow-hidden divide-y divide-hairline">
            {sales.map((sale) => {
              const meta = ASSET_META[sale.type];
              const totalSale = sale.amount * sale.sell_price;
              const totalCost = sale.amount * sale.buy_price;
              const profit = totalSale - totalCost;
              const pct = totalCost > 0 ? (profit / totalCost) * 100 : 0;
              const positive = profit >= 0;

              return (
                <SwipeableRow
                  key={sale.id}
                  onDelete={() => handleDeleteSale(sale)}
                  onClick={() => onSelectSale(sale)}
                >
                  <div className="px-4 py-3.5 flex items-center justify-between gap-3 group hover-surface transition-colors">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <AssetBadge type={sale.type} size="md" />
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-semibold text-ink-primary truncate">{meta.shortName}</p>
                        <p className="text-[12px] text-ink-secondary tabular-nums mt-0.5 truncate">
                          {formatAmount(sale.amount, sale.type)} · {formatDateSafe(sale.sold_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="text-[15px] font-semibold text-ink-primary tabular-nums whitespace-nowrap">
                          {isBalanceVisible ? formatTRY(totalSale) : '₺••••'}
                        </p>
                        <p
                          className={`text-[11.5px] font-semibold tabular-nums mt-0.5 inline-flex items-center justify-end gap-1 whitespace-nowrap ${
                            positive ? 'text-gain' : 'text-loss'
                          }`}
                        >
                          {isBalanceVisible ? (
                            <>
                              {positive ? (
                                <TrendingUp className="h-3 w-3 shrink-0" />
                              ) : (
                                <TrendingDown className="h-3 w-3 shrink-0" />
                              )}
                              <span>
                                {positive ? '+' : '−'}
                                {formatTRY(Math.abs(profit))}
                              </span>
                              <span className="opacity-80">
                                ({positive ? '+' : '−'}%
                                {Math.abs(pct).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })})
                              </span>
                            </>
                          ) : (
                            '••••'
                          )}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-row-control="true"
                        aria-label="Satış kaydını sil"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSale(sale);
                        }}
                        className="hidden sm:flex pressable-sm h-7 w-7 rounded-lg hover-surface items-center justify-center text-loss opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <ChevronRight className="h-4 w-4 text-ink-tertiary shrink-0" />
                    </div>
                  </div>
                </SwipeableRow>
              );
            })}
          </div>
          <p className="text-[11px] text-ink-tertiary px-2 sm:hidden">
            Kaydı silmek için satırı sola kaydırın.
          </p>
        </>
      )}
    </div>
  );
}
