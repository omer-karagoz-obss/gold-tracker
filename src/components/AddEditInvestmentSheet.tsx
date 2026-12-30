import { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Check, Folder, RefreshCw } from 'lucide-react';
import type { AssetType, Investment } from '../lib/supabase';
import { ASSET_META, ASSET_ORDER, parseLocaleNumber, formatTRY, formatPrice, getTodayInputValue, triggerHaptic } from '../lib/assets';
import { usePrices } from '../context/PricesContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { BottomSheet } from './BottomSheet';
import { AssetBadge } from './AssetBadge';

const LAST_PORTFOLIO_KEY = 'kenz_last_portfolio_id';

interface AddEditInvestmentSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: AssetType;
  initialPortfolioId?: string | null;
  editingInvestment?: Investment | null;
}

export function AddEditInvestmentSheet({
  isOpen,
  onClose,
  initialType,
  initialPortfolioId,
  editingInvestment,
}: AddEditInvestmentSheetProps) {
  const { prices } = usePrices();
  const { portfolios, addInvestment, updateInvestment } = useStore();
  const { showToast } = useToast();

  const isEditing = Boolean(editingInvestment);

  const [selectedType, setSelectedType] = useState<AssetType>('gold');
  const [searchQuery, setSearchQuery] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [dateStr, setDateStr] = useState(getTodayInputValue());
  const [portfolioId, setPortfolioId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track whether user manually edited the price so background price refreshes NEVER overwrite it!
  const priceTouchedRef = useRef(false);

  const formatForInput = (num: number, type: AssetType) => {
    if (!num) return '';
    const digits = type === 'tl' ? 2 : ASSET_META[type].fractionDigits >= 4 ? 4 : 2;
    return num.toFixed(digits).replace('.', ',');
  };

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSearchQuery('');

    if (editingInvestment) {
      priceTouchedRef.current = true;
      setSelectedType(editingInvestment.type);
      setAmountStr(String(editingInvestment.amount).replace('.', ','));
      setPriceStr(formatForInput(editingInvestment.purchase_price, editingInvestment.type));
      const d = editingInvestment.purchase_date;
      setDateStr(
        /^\d{4}-\d{2}-\d{2}$/.test(d)
          ? d
          : new Date(d).toISOString().split('T')[0]
      );
      setPortfolioId(editingInvestment.portfolio_id ?? null);
    } else {
      const startType = initialType ?? 'gold';
      priceTouchedRef.current = false;
      setSelectedType(startType);
      setAmountStr('');
      setDateStr(getTodayInputValue());

      if (startType === 'tl') {
        setPriceStr('1');
      } else {
        const liveSell = prices[startType]?.sellingPrice ?? 0;
        setPriceStr(liveSell > 0 ? formatForInput(liveSell, startType) : '');
      }

      if (initialPortfolioId !== undefined) {
        setPortfolioId(initialPortfolioId);
      } else {
        try {
          const saved = localStorage.getItem(LAST_PORTFOLIO_KEY);
          setPortfolioId(saved && portfolios.some((p) => p.id === saved) ? saved : null);
        } catch {
          setPortfolioId(null);
        }
      }
    }
    // Intentionally omit `prices` so background refreshes don't wipe user input
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingInvestment, initialType, initialPortfolioId]);

  const handleSelectType = (type: AssetType) => {
    triggerHaptic(5);
    setSelectedType(type);
    setError(null);
    if (type === 'tl') {
      setPriceStr('1');
      priceTouchedRef.current = true;
    } else if (!priceTouchedRef.current || !isEditing) {
      const liveSell = prices[type]?.sellingPrice ?? 0;
      setPriceStr(liveSell > 0 ? formatForInput(liveSell, type) : '');
      priceTouchedRef.current = false;
    }
  };

  const applyLivePrice = () => {
    const liveSell = prices[selectedType]?.sellingPrice ?? 0;
    if (liveSell > 0) {
      triggerHaptic(6);
      setPriceStr(formatForInput(liveSell, selectedType));
      priceTouchedRef.current = false;
    }
  };

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return ASSET_ORDER;
    return ASSET_ORDER.filter((type) => {
      const meta = ASSET_META[type];
      return (
        meta.name.toLocaleLowerCase('tr-TR').includes(q) ||
        meta.symbol.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [searchQuery]);

  const parsedAmount = parseLocaleNumber(amountStr);
  const parsedPrice = selectedType === 'tl' ? 1 : parseLocaleNumber(priceStr);
  const totalCost = parsedAmount > 0 && parsedPrice > 0 ? parsedAmount * parsedPrice : 0;
  const meta = ASSET_META[selectedType];
  const livePrice = prices[selectedType]?.sellingPrice ?? 0;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    if (parsedAmount <= 0) {
      setError('Lütfen 0’dan büyük geçerli bir miktar girin.');
      return;
    }
    if (parsedPrice <= 0) {
      setError('Lütfen 0’dan büyük geçerli bir alış fiyatı girin.');
      return;
    }
    if (!dateStr) {
      setError('Lütfen geçerli bir alış tarihi seçin.');
      return;
    }

    setSubmitting(true);
    const isoDate = new Date(`${dateStr}T12:00:00`).toISOString();

    if (editingInvestment) {
      const res = await updateInvestment(editingInvestment.id, {
        type: selectedType,
        amount: parsedAmount,
        purchase_price: parsedPrice,
        purchase_date: isoDate,
        portfolio_id: portfolioId,
      });
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      triggerHaptic(10);
      showToast({ type: 'success', message: `${meta.name} güncellendi.` });
      onClose();
    } else {
      const res = await addInvestment({
        type: selectedType,
        amount: parsedAmount,
        purchase_price: parsedPrice,
        purchase_date: isoDate,
        portfolio_id: portfolioId,
      });
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      try {
        if (portfolioId) localStorage.setItem(LAST_PORTFOLIO_KEY, portfolioId);
        else localStorage.removeItem(LAST_PORTFOLIO_KEY);
      } catch {
        /* ignore */
      }
      triggerHaptic(10);
      showToast({ type: 'success', message: `${meta.name} portföye eklendi.` });
      onClose();
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Varlığı Düzenle' : 'Varlık Ekle'}
      subtitle={isEditing || initialType ? meta.name : 'Tür seçin ve işlem bilgilerini girin'}
      footer={
        <div className="space-y-3">
          {totalCost > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-[13px] font-medium text-ink-secondary">Toplam Maliyet</span>
              <span className="text-[18px] font-bold tracking-[-0.02em] text-ink-primary tabular-nums">
                {formatTRY(totalCost)}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={submitting || parsedAmount <= 0 || parsedPrice <= 0}
            className="w-full py-3.5 rounded-2xl bg-bullion text-bullion-ink font-semibold text-[15px] pressable hover-accent disabled:bg-surface-muted disabled:text-ink-tertiary disabled:border disabled:border-hairline disabled:pointer-events-none flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <span className="h-5 w-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : (
              <>
                <Check className="h-4.5 w-4.5" strokeWidth={2.5} />
                <span>{isEditing ? 'Değişiklikleri Kaydet' : 'Portföye Ekle'}</span>
              </>
            )}
          </button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Asset type picker (hidden on direct add from market row unless editing) */}
        {!initialType && (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-tertiary pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Altın, gümüş veya döviz ara..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface-muted border border-hairline text-ink-primary placeholder:text-ink-tertiary focus:border-bullion focus:outline-none transition-colors"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              {filteredAssets.map((type) => {
                const itemMeta = ASSET_META[type];
                const active = type === selectedType;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleSelectType(type)}
                    className={`pressable-sm shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-bullion-soft border-bullion text-ink-primary'
                        : 'bg-surface border-hairline text-ink-secondary hover-surface'
                    }`}
                  >
                    <AssetBadge type={type} size="sm" className="!h-7 !w-7 !rounded-lg" />
                    <span>{itemMeta.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected asset preview when direct add */}
        {initialType && !isEditing && (
          <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-muted border border-hairline">
            <AssetBadge type={selectedType} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[16px] text-ink-primary truncate">{meta.name}</p>
              <p className="text-[13px] text-ink-secondary tabular-nums">
                Güncel Satış: {livePrice > 0 ? formatPrice(livePrice, selectedType) : '—'}
              </p>
            </div>
          </div>
        )}

        {/* Form Fields */}
        <div className="rounded-2xl border border-hairline bg-canvas-subtle/60 dark:bg-surface-muted/40 overflow-hidden divide-y divide-hairline">
          <label className="block px-4 py-3">
            <span className="block text-[12px] font-medium text-ink-secondary mb-1">
              Miktar ({meta.unit})
            </span>
            <input
              type="text"
              inputMode="decimal"
              enterKeyHint="next"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                setError(null);
              }}
              placeholder="0,00"
              autoFocus={!isEditing}
              className="w-full bg-transparent text-[20px] font-semibold tracking-[-0.015em] text-ink-primary placeholder:text-ink-tertiary focus:outline-none tabular-nums"
            />
          </label>

          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="kenz-price-input" className="text-[12px] font-medium text-ink-secondary">
                Birim Alış Fiyatı (₺)
              </label>
              {selectedType !== 'tl' && livePrice > 0 && (
                <button
                  type="button"
                  onClick={applyLivePrice}
                  className="pressable-sm inline-flex items-center gap-1 text-[12px] font-semibold text-bullion"
                >
                  <RefreshCw className="h-3 w-3" />
                  Güncel: {formatPrice(livePrice, selectedType)}
                </button>
              )}
            </div>
            <input
              id="kenz-price-input"
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              value={selectedType === 'tl' ? '1,00' : priceStr}
              disabled={selectedType === 'tl'}
              onChange={(e) => {
                priceTouchedRef.current = true;
                setPriceStr(e.target.value);
                setError(null);
              }}
              placeholder="0,00"
              className="w-full bg-transparent text-[20px] font-semibold tracking-[-0.015em] text-ink-primary placeholder:text-ink-tertiary disabled:opacity-55 focus:outline-none tabular-nums"
            />
          </div>

          <label className="block px-4 py-3">
            <span className="block text-[12px] font-medium text-ink-secondary mb-1">Alış Tarihi</span>
            <input
              type="date"
              max={getTodayInputValue()}
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full bg-transparent text-[16px] font-medium text-ink-primary focus:outline-none tabular-nums"
            />
          </label>
        </div>

        {/* Portfolio chips */}
        <div className="space-y-2">
          <span className="block text-[12px] font-medium text-ink-secondary px-1">Portföy Listesi</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPortfolioId(null)}
              className={`pressable-sm inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[13px] font-medium transition-colors ${
                portfolioId === null
                  ? 'bg-bullion-soft border-bullion text-ink-primary'
                  : 'bg-surface border-hairline text-ink-secondary hover-surface'
              }`}
            >
              <Folder className="h-3.5 w-3.5" />
              Kategorisiz
            </button>
            {portfolios.map((pf) => {
              const active = portfolioId === pf.id;
              return (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPortfolioId(pf.id)}
                  className={`pressable-sm inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-bullion-soft border-bullion text-ink-primary'
                      : 'bg-surface border-hairline text-ink-secondary hover-surface'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: pf.color }}
                  />
                  {pf.name}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <p className="text-[13px] font-medium text-loss bg-loss-soft rounded-xl px-3.5 py-2.5" role="alert">
            {error}
          </p>
        )}
      </form>
    </BottomSheet>
  );
}
