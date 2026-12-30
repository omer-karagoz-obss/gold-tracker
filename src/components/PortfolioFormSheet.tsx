import { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import type { Portfolio } from '../lib/supabase';
import { PORTFOLIO_COLORS, triggerHaptic } from '../lib/assets';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { BottomSheet } from './BottomSheet';

interface PortfolioFormSheetProps {
  isOpen: boolean;
  onClose: () => void;
  editingPortfolio?: Portfolio | null;
}

export function PortfolioFormSheet({ isOpen, onClose, editingPortfolio }: PortfolioFormSheetProps) {
  const { addPortfolio, updatePortfolio } = useStore();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PORTFOLIO_COLORS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingPortfolio) {
      setName(editingPortfolio.name);
      setDescription(editingPortfolio.description ?? '');
      setColor(editingPortfolio.color || PORTFOLIO_COLORS[0]);
    } else {
      setName('');
      setDescription('');
      setColor(PORTFOLIO_COLORS[0]);
    }
  }, [isOpen, editingPortfolio]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Lütfen liste adı girin.');
      return;
    }

    setSubmitting(true);
    if (editingPortfolio) {
      const res = await updatePortfolio(editingPortfolio.id, {
        name: trimmed,
        description: description.trim() || null,
        color,
      });
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      triggerHaptic(8);
      showToast({ type: 'success', message: `"${trimmed}" güncellendi.` });
      onClose();
    } else {
      const res = await addPortfolio({
        name: trimmed,
        description: description.trim() || null,
        icon: 'folder',
        color,
      });
      setSubmitting(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      triggerHaptic(8);
      showToast({ type: 'success', message: `"${trimmed}" listesi oluşturuldu.` });
      onClose();
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={editingPortfolio ? 'Listeyi Düzenle' : 'Yeni Liste Oluştur'}
      footer={
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={submitting || !name.trim()}
          className="w-full py-3.5 rounded-2xl bg-bullion text-bullion-ink font-semibold text-[15px] pressable hover-accent disabled:bg-surface-muted disabled:text-ink-tertiary disabled:border disabled:border-hairline disabled:pointer-events-none flex items-center justify-center gap-2 transition-colors"
        >
          {submitting ? (
            <span className="h-5 w-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
          ) : (
            <>
              <Check className="h-4.5 w-4.5" strokeWidth={2.5} />
              <span>{editingPortfolio ? 'Kaydet' : 'Liste Oluştur'}</span>
            </>
          )}
        </button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-2xl border border-hairline bg-canvas-subtle/60 dark:bg-surface-muted/40 overflow-hidden divide-y divide-hairline">
          <label className="block px-4 py-3">
            <span className="block text-[12px] font-medium text-ink-secondary mb-1">Liste Adı</span>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="Örn. Uzun Vadeli Altın"
              autoFocus
              className="w-full bg-transparent text-[16px] font-medium text-ink-primary placeholder:text-ink-tertiary focus:outline-none"
            />
          </label>

          <label className="block px-4 py-3">
            <span className="block text-[12px] font-medium text-ink-secondary mb-1">
              Açıklama (isteğe bağlı)
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kısa bir not ekleyin"
              className="w-full bg-transparent text-[15px] text-ink-primary placeholder:text-ink-tertiary focus:outline-none"
            />
          </label>
        </div>

        <div>
          <span className="block text-[12px] font-medium text-ink-secondary mb-2.5 px-1">Renk</span>
          <div className="flex flex-wrap gap-3 px-1">
            {PORTFOLIO_COLORS.map((swatch) => {
              const selected = swatch === color;
              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Renk ${swatch}`}
                  onClick={() => {
                    triggerHaptic(5);
                    setColor(swatch);
                  }}
                  className={`pressable-sm h-10 w-10 rounded-full flex items-center justify-center transition-transform ${
                    selected ? 'scale-110 ring-2 ring-offset-2 ring-offset-surface ring-ink-primary/40' : ''
                  }`}
                  style={{ backgroundColor: swatch }}
                >
                  {selected && <Check className="h-4.5 w-4.5 text-white" strokeWidth={2.8} />}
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
