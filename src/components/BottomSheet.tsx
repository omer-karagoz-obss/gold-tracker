import { useEffect, useRef, ReactNode } from 'react';
import { AnimatePresence, motion, useMotionValue, animate } from 'framer-motion';
import { X } from 'lucide-react';
import { triggerHaptic } from '../lib/assets';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}

// Apple WWDC 2018 exponential-decay momentum projection
function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.998): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

// Apple WWDC 2018 progressive rubber-band resistance past top boundary
function rubberband(offset: number, dimension = 240, constant = 0.55): number {
  return (offset * dimension * constant) / (dimension + constant * Math.abs(offset));
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'max-w-lg',
}: BottomSheetProps) {
  const y = useMotionValue(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    samples: Array<{ y: number; t: number }>;
  }>({ active: false, pointerId: null, startY: 0, samples: [] });

  useEffect(() => {
    if (!isOpen) return;
    y.set(0);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, y]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = performance.now();
    dragState.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY - y.get(),
      samples: [{ y: e.clientY, t: now }],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || dragState.current.pointerId !== e.pointerId) return;
    const rawDelta = e.clientY - dragState.current.startY;
    const clamped = rawDelta < 0 ? -rubberband(Math.abs(rawDelta)) : rawDelta;
    y.set(clamped);

    const now = performance.now();
    const samples = dragState.current.samples;
    samples.push({ y: e.clientY, t: now });
    if (samples.length > 5) samples.shift();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || dragState.current.pointerId !== e.pointerId) return;
    dragState.current.active = false;
    dragState.current.pointerId = null;

    const samples = dragState.current.samples;
    let velocity = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.005) velocity = (last.y - first.y) / dt;
    }

    const currentY = y.get();
    const projected = currentY + projectMomentum(velocity, 0.992);
    const height = sheetRef.current?.offsetHeight || 400;

    if (projected > height * 0.34 || currentY > 110 || velocity > 700) {
      triggerHaptic(6);
      onClose();
    } else {
      animate(y, 0, {
        type: 'spring',
        bounce: 0.14,
        duration: 0.34,
        velocity,
      });
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[3px]"
          />

          {/* Sheet Surface */}
          <motion.div
            ref={sheetRef}
            style={{ y }}
            initial={{ y: '100%', opacity: 0.96 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.36 }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[92dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-surface border border-hairline shadow-sheet overflow-hidden`}
          >
            {/* Grab Handle + Header (1:1 drag zone) */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="shrink-0 px-5 pt-2.5 pb-3.5 border-b border-hairline touch-none cursor-grab active:cursor-grabbing"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-tertiary/50 sm:hidden" />
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-ink-primary truncate">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-[13px] text-ink-secondary truncate mt-0.5">{subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label="Kapat"
                  className="pressable-sm h-8 w-8 rounded-full bg-surface-muted flex items-center justify-center text-ink-secondary shrink-0"
                >
                  <X className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 sheet-scroll px-5 py-5">{children}</div>

            {/* Optional Pinned Footer */}
            {footer && (
              <div
                className="shrink-0 px-5 pt-3 border-t border-hairline bg-surface/95 backdrop-blur-md"
                style={{ paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))' }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
