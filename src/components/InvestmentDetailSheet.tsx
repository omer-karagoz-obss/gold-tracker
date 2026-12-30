import { Pencil, Banknote, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import type { Investment } from '../lib/supabase';
import { ASSET_META, formatTRY, formatAmount, formatPrice, formatDateSafe } from '../lib/assets';
import { usePrices } from '../context/PricesContext';
import { useStore } from '../context/StoreContext';
import { BottomSheet } from './BottomSheet';
import { AssetBadge } from './AssetBadge';

interface InvestmentDetailSheetProps {
  investment: Investment | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (inv: Investment) => void;
  onSell: (inv: Investment) => void;
  onDelete: (inv: Investment) => void;
}

export function InvestmentDetailSheet({
  investment,
  isOpen,
  onClose,
  onEdit,
  onSell,
  onDelete,
}: InvestmentDetailSheetProps) {
  const { prices } = usePrices();
  const { portfolios } = useStore();

  const meta = investment ? ASSET_META[investment.type] : null;
  const currentPrice = investment ? prices[investment.type]?.sellingPrice ?? 0 : 0;
  const currentValue = investment ? investment.amount * currentPrice : 0;
  const costValue = investment ? investment.amount * investment.purchase_price : 0;
  const gain = currentValue - costValue;
  const gainPct = costValue > 0 ? (gain / costValue) * 100 : 0;
  const positive = gain >= 0;
  const portfolioName = investment?.portfolio_id
    ? portfolios.find((p) => p.id === investment.portfolio_id)?.name ?? 'Kategorisiz'
    : 'Kategorisiz';

  return (
    <BottomSheet
      isOpen={isOpen && Boolean(investment)}
      onClose={onClose}
      title={meta?.name ?? 'Varlık Detayı'}
      subtitle={investment ? formatAmount(investment.amount, investment.type) : undefined}
      footer={
        investment ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(investment);
              }}
              className="flex-1 py-3 rounded-2xl bg-surface-muted border border-hairline text-[14px] font-semibold text-ink-primary pressable hover-surface inline-flex items-center justify-center gap-1.5"
            >
              <Pencil className="h-4 w-4" />
              Düzenle
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSell(investment);
              }}
              className="flex-1 py-3 rounded-2xl bg-gain text-white text-[14px] font-semibold pressable hover-accent inline-flex items-center justify-center gap-1.5"
            >
              <Banknote className="h-4 w-4" />
              Sat
            </button>
            <button
              type="button"
              aria-label="Varlığı sil"
              onClick={() => {
                onClose();
                onDelete(investment);
              }}
              className="h-[46px] w-[46px] rounded-2xl bg-loss-soft text-loss pressable flex items-center justify-center shrink-0"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          </div>
        ) : undefined
      }
    >
      {investment && meta && (
        <div className="space-y-5">
          <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-muted border border-hairline">
            <AssetBadge type={investment.type} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-ink-secondary">Anlık Değer</p>
              <p className="text-[26px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums leading-tight">
                {formatTRY(currentValue)}
              </p>
              <div
                className={`inline-flex items-center gap-1 text-[13.5px] font-semibold tabular-nums mt-1 ${
                  positive ? 'text-gain' : 'text-loss'
                }`}
              >
                {positive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                <span>
                  {positive ? '+' : '−'}
                  {formatTRY(Math.abs(gain))} ({positive ? '+' : '−'}
                  {Math.abs(gainPct).toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-hairline divide-y divide-hairline overflow-hidden">
            {[
              { label: 'Miktar', value: formatAmount(investment.amount, investment.type) },
              { label: 'Birim Alış Fiyatı', value: formatPrice(investment.purchase_price, investment.type) },
              { label: 'Güncel Birim Fiyat', value: formatPrice(currentPrice, investment.type), accent: true },
              { label: 'Toplam Maliyet', value: formatTRY(costValue) },
              { label: 'Alış Tarihi', value: formatDateSafe(investment.purchase_date) },
              { label: 'Liste', value: portfolioName },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between px-4 py-3 text-[14.5px]">
                <span className="text-ink-secondary">{row.label}</span>
                <span
                  className={`font-semibold tabular-nums ${
                    row.accent ? 'text-bullion' : 'text-ink-primary'
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
