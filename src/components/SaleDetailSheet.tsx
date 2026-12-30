import { TrendingUp, TrendingDown, Trash2 } from 'lucide-react';
import type { Sale } from '../lib/supabase';
import { ASSET_META, formatTRY, formatAmount, formatPrice, formatDateSafe } from '../lib/assets';
import { BottomSheet } from './BottomSheet';
import { AssetBadge } from './AssetBadge';

interface SaleDetailSheetProps {
  sale: Sale | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete: (sale: Sale) => void;
}

export function SaleDetailSheet({ sale, isOpen, onClose, onDelete }: SaleDetailSheetProps) {
  const meta = sale ? ASSET_META[sale.type] : null;
  const totalSale = sale ? sale.amount * sale.sell_price : 0;
  const totalCost = sale ? sale.amount * sale.buy_price : 0;
  const profit = totalSale - totalCost;
  const pct = totalCost > 0 ? (profit / totalCost) * 100 : 0;
  const positive = profit >= 0;

  return (
    <BottomSheet
      isOpen={isOpen && Boolean(sale)}
      onClose={onClose}
      title={meta?.name ?? 'Satış Detayı'}
      subtitle={sale ? `Satılan: ${formatAmount(sale.amount, sale.type)}` : undefined}
      footer={
        sale ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(sale);
            }}
            className="w-full py-3 rounded-2xl bg-loss-soft text-loss text-[14.5px] font-semibold pressable inline-flex items-center justify-center gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Satış Kaydını Sil
          </button>
        ) : undefined
      }
    >
      {sale && meta && (
        <div className="space-y-5">
          <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-muted border border-hairline">
            <AssetBadge type={sale.type} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium text-ink-secondary">Toplam Satış Tutarı</p>
              <p className="text-[26px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums leading-tight">
                {formatTRY(totalSale)}
              </p>
              <div
                className={`inline-flex items-center gap-1 text-[13.5px] font-semibold tabular-nums mt-1 ${
                  positive ? 'text-gain' : 'text-loss'
                }`}
              >
                {positive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                <span>
                  {positive ? '+' : '−'}
                  {formatTRY(Math.abs(profit))} ({positive ? '+' : '−'}
                  {Math.abs(pct).toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-hairline divide-y divide-hairline overflow-hidden">
            {[
              { label: 'Satılan Miktar', value: formatAmount(sale.amount, sale.type) },
              { label: 'Birim Alış Fiyatı', value: formatPrice(sale.buy_price, sale.type) },
              { label: 'Birim Satış Fiyatı', value: formatPrice(sale.sell_price, sale.type), accent: true },
              { label: 'Toplam Maliyet', value: formatTRY(totalCost) },
              { label: 'Alış Tarihi', value: formatDateSafe(sale.purchase_date) },
              { label: 'Satış Tarihi', value: formatDateSafe(sale.sold_at) },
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
