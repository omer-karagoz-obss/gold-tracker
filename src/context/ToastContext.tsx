import { createContext, useContext, useState, useCallback, useEffect, useRef, forwardRef, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, Undo2, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

interface ToastContextType {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const ToastCard = forwardRef<HTMLDivElement, { item: ToastItem; onDismiss: (id: string) => void }>(
  function ToastCard({ item, onDismiss }, ref) {
    const remainingRef = useRef(item.duration ?? (item.onAction ? 4800 : 3000));
    const startRef = useRef(Date.now());
    const timerRef = useRef<number | null>(null);

    const clearTimer = useCallback(() => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }, []);

    const startTimer = useCallback(() => {
      clearTimer();
      startRef.current = Date.now();
      timerRef.current = window.setTimeout(() => {
        onDismiss(item.id);
      }, Math.max(400, remainingRef.current));
    }, [clearTimer, item.id, onDismiss]);

    useEffect(() => {
      startTimer();
      const handleVisibility = () => {
        if (document.hidden) {
          remainingRef.current -= Date.now() - startRef.current;
          clearTimer();
        } else {
          startTimer();
        }
      };
      document.addEventListener('visibilitychange', handleVisibility);
      return () => {
        clearTimer();
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    }, [startTimer, clearTimer]);

    const Icon = item.type === 'success' ? CheckCircle2 : item.type === 'error' ? AlertCircle : Info;
    const iconColor =
      item.type === 'success'
        ? 'text-gain'
        : item.type === 'error'
          ? 'text-loss'
          : 'text-bullion';

    return (
      <motion.div
        ref={ref}
        layout
        initial={{ opacity: 0, y: -16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12, scale: 0.96 }}
        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
        className="pointer-events-auto flex items-center gap-3 rounded-2xl px-3.5 py-3 shadow-float border border-hairline bg-surface/95 backdrop-blur-xl text-ink-primary max-w-sm w-full"
        role="status"
        aria-live="polite"
      >
        <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} />
        <span className="text-sm font-medium leading-snug flex-1 min-w-0">{item.message}</span>
        {item.actionLabel && item.onAction && (
          <button
            type="button"
            onClick={() => {
              item.onAction?.();
              onDismiss(item.id);
            }}
            className="pressable-sm inline-flex items-center gap-1 rounded-xl bg-bullion-soft px-2.5 py-1.5 text-xs font-semibold text-bullion shrink-0"
          >
            <Undo2 className="h-3.5 w-3.5" />
            {item.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          aria-label="Bildirimi kapat"
          className="pressable-sm p-1 rounded-full text-ink-tertiary hover-surface shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </motion.div>
    );
  }
);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 3));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div
        className="fixed left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 px-4 w-full max-w-md pointer-events-none"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {toasts.map((toast) => (
            <ToastCard key={toast.id} item={toast} onDismiss={dismissToast} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
