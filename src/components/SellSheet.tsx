import { useState, useEffect } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import type { Investment } from '../lib/supabase';
import { ASSET_META, parseLocaleNumber, formatTRY, formatAmount, formatPrice, getTodayInputValue, triggerHaptic } from '../lib/assets';
import { usePrices } from '../context/PricesContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { BottomSheet } from './BottomSheet';
import { AssetBadge } from './AssetBadge';

interface SellSheetProps {
  investment: Investment | null;
  isOpen: boolean;
  onClose: () => void;
  onSold?: () => void;
}

const PERCENT_PRESETS = [
  { label: '%25', value: 0.25 },
  { label: '%50', value: 0.5 },
  { label: '%75', value: 0.75 },
  { label: 'Tümü', value: 1 },
];

export function SellSheet({ investment, isOpen, onClose, onSold }: SellSheetProps) {
  const { prices } = usePrices();
  const { sellInvestment } = useStore();
  const { showToast } = useToast();

  const [amountStr, setAmountStr] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [saleDate, setSaleDate] = useState(getTodayInputValue());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!investment || !isOpen) return;
    setError(null);
    setAmountStr(String(investment.amount).replace('.', ','));
    const buyRate = prices[investment.type]?.buyingPrice ?? 0;
    const digits = investment.type === 'tl' ? 2 : ASSET_META[investment.type].fractionDigits >= 4 ? 4 : 2;
    setPriceStr(buyRate > 0 ? buyRate.toFixed(digits).replace('.', ',') : '');
    setSaleDate(getTodayInputValue());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [investment, isOpen]);

  const meta = investment ? ASSET_META[investment.type] : null;
  const amount = parseLocaleNumber(amountStr);
  const sellPrice = parseLocaleNumber(priceStr);
  const totalProceeds = amount > 0 && sellPrice > 0 ? amount * sellPrice : 0;
  const costBasis = investment && amount > 0 ? amount * investment.purchase_price : 0;
  const profit = totalProceeds - costBasis;
  const profitPercent = costBasis > 0 ? (profit / costBasis) * 100 : 0;
  const liveBuyRate = investment ? prices[investment.type]?.buyingPrice ?? 0 : 0;

  const handleConfirm = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!investment || !meta) return;
    setError(null);

    if (amount <= 0) {
      setError('Lütfen 0’dan büyük bir satış miktarı girin.');
      return;
    }
    if (amount > investment.amount + 1e-9) {
      setError(`En fazla ${formatAmount(investment.amount, investment.type)} satabilirsiniz.`);
      return;
    }
    if (sellPrice <= 0) {
      setError('Lütfen geçerli bir satış fiyatı girin.');
      return;
    }

    setSubmitting(true);
    const res = await sellInvestment(investment.id, sellPrice, amount, saleDate);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    triggerHaptic([10, 40, 10]);
    showToast({
      type: 'success',
      message: `${formatAmount(amount, investment.type)} ${meta.shortName} satıldı.`,
    });
    onClose();
    onSold?.();
  };

  return (
    <BottomSheet
      isOpen={isOpen && Boolean(investment)}
      onClose={onClose}
      title="Varlık Satışı"
      subtitle={investment && meta ? `Mevcut: ${formatAmount(investment.amount, investment.type)}` : undefined}
      footer={
        <button
          type="button"
          onClick={() => handleConfirm()}
          disabled={submitting || !investment || amount <= 0 || sellPrice <= 0}
          className="w-full py-3.5 rounded-2xl bg-gain text-white font-semibold text-[15px] pressable hover-accent disabled:bg-surface-muted disabled:text-ink-tertiary disabled:border disabled:border-hairline disabled:pointer-events-none flex items-center justify-center gap-2 transition-colors"
        >
          {submitting ? (
            <span className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <>
              <Check className="h-4.5 w-4.5" strokeWidth={2.5} />
              <span>Satışı Onayla</span>
            </>
          )}
        </button>
      }
    >
      {investment && meta && (
        <form onSubmit={handleConfirm} className="space-y-5">
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-muted border border-hairline">
            <AssetBadge type={investment.type} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-semibold text-ink-primary">{meta.name}</p>
              <p className="text-[13px] text-ink-secondary tabular-nums">
                Birim Maliyet: {formatPrice(investment.purchase_price, investment.type)}
              </p>
            </div>
          </div>

          {/* Preset percentage chips */}
          <div className="grid grid-cols-4 gap-2">
            {PERCENT_PRESETS.map((preset) => {
              const targetAmt = Number((investment.amount * preset.value).toFixed(4));
              const active = Math.abs(amount - targetAmt) < 1e-4;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    triggerHaptic(5);
                    setAmountStr(String(targetAmt).replace('.', ','));
                    setError(null);
                  }}
                  className={`pressable-sm py-2 rounded-xl text-[13px] font-semibold border transition-colors ${
                    active
                      ? 'bg-bullion-soft border-bullion text-ink-primary'
                      : 'bg-surface border-hairline text-ink-secondary hover-surface'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-hairline bg-canvas-subtle/60 dark:bg-surface-muted/40 overflow-hidden divide-y divide-hairline">
            <label className="block px-4 py-3">
              <span className="block text-[12px] font-medium text-ink-secondary mb-1">
                Satılacak Miktar ({meta.unit})
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  setError(null);
                }}
                className="w-full bg-transparent text-[20px] font-semibold text-ink-primary tabular-nums focus:outline-none"
              />
            </label>

            <div className="px-4 py-3">
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="kenz-sell-price" className="text-[12px] font-medium text-ink-secondary">
                  Birim Satış Fiyatı (₺)
                </label>
                {liveBuyRate > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const digits = investment.type === 'tl' ? 2 : meta.fractionDigits >= 4 ? 4 : 2;
                      setPriceStr(liveBuyRate.toFixed(digits).replace('.', ','));
                    }}
                    className="pressable-sm inline-flex items-center gap-1 text-[12px] font-semibold text-bullion"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Alış kuru: {formatPrice(liveBuyRate, investment.type)}
                  </button>
                )}
              </div>
              <input
                id="kenz-sell-price"
                type="text"
                inputMode="decimal"
                value={priceStr}
                onChange={(e) => {
                  setPriceStr(e.target.value);
                  setError(null);
                }}
                className="w-full bg-transparent text-[20px] font-semibold text-ink-primary tabular-nums focus:outline-none"
              />
            </div>

            <label className="block px-4 py-3">
              <span className="block text-[12px] font-medium text-ink-secondary mb-1">Satış Tarihi</span>
              <input
                type="date"
                max={getTodayInputValue()}
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full bg-transparent text-[16px] font-medium text-ink-primary tabular-nums focus:outline-none"
              />
            </label>
          </div>

          <div className="rounded-2xl bg-surface-muted border border-hairline p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[14px]">
              <span className="text-ink-secondary">Toplam Satış Tutarı</span>
              <span className="font-bold text-ink-primary tabular-nums">{formatTRY(totalProceeds)}</span>
            </div>
            <div className="flex items-center justify-between text-[14px]">
              <span className="text-ink-secondary">Tahmini Kâr / Zarar</span>
              <span className={`font-bold tabular-nums ${profit >= 0 ? 'text-gain' : 'text-loss'}`}>
                {profit >= 0 ? '+' : '−'}
                {formatTRY(Math.abs(profit))}
                {costBasis > 0 && ` (${profit >= 0 ? '+' : '−'}${Math.abs(profitPercent).toFixed(2)}%)`}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-[13px] font-medium text-loss bg-loss-soft rounded-xl px-3.5 py-2.5" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </BottomSheet>
  );
}
