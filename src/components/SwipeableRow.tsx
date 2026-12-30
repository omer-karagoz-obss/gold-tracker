import { memo, useRef, ReactNode } from 'react';
import { motion, useMotionValue, animate } from 'framer-motion';
import { Pencil, Banknote, Trash2 } from 'lucide-react';
import { triggerHaptic } from '../lib/assets';

interface SwipeableRowProps {
  children: ReactNode;
  onEdit?: () => void;
  onSell?: () => void;
  onDelete?: () => void;
  onClick?: () => void;
  className?: string;
}

const ACTION_WIDTH = 68;

function rubberband(offset: number, dim = 90, c = 0.45): number {
  return (offset * dim * c) / (dim + c * Math.abs(offset));
}

export const SwipeableRow = memo(function SwipeableRow({
  children,
  onEdit,
  onSell,
  onDelete,
  onClick,
  className = '',
}: SwipeableRowProps) {
  const actions = [
    onEdit ? { key: 'edit', label: 'Düzenle', icon: Pencil, bg: '#C98A16', handler: onEdit } : null,
    onSell ? { key: 'sell', label: 'Sat', icon: Banknote, bg: '#15803D', handler: onSell } : null,
    onDelete ? { key: 'delete', label: 'Sil', icon: Trash2, bg: '#C8232C', handler: onDelete } : null,
  ].filter(Boolean) as Array<{
    key: string;
    label: string;
    icon: typeof Pencil;
    bg: string;
    handler: () => void;
  }>;

  const totalActionWidth = actions.length * ACTION_WIDTH;
  const x = useMotionValue(0);
  const openRef = useRef(false);
  const didDragRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    baseX: number;
    lockedAxis: 'none' | 'x' | 'y';
    samples: Array<{ x: number; t: number }>;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    baseX: 0,
    lockedAxis: 'none',
    samples: [],
  });

  const snapTo = (target: number, velocity = 0) => {
    openRef.current = target < 0;
    animate(x, target, {
      type: 'spring',
      bounce: target < 0 ? 0.1 : 0,
      duration: 0.3,
      velocity,
    });
  };

  if (actions.length === 0) {
    return (
      <div className={className} onClick={onClick}>
        {children}
      </div>
    );
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Ignore pointer drags started on nested action buttons
    if ((e.target as HTMLElement).closest('button[data-row-control="true"]')) return;

    didDragRef.current = false;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: x.get(),
      lockedAxis: 'none',
      samples: [{ x: e.clientX, t: performance.now() }],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (st.pointerId !== e.pointerId) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;

    if (st.lockedAxis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        st.lockedAxis = 'y';
        return;
      }
      st.lockedAxis = 'x';
      didDragRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    if (st.lockedAxis !== 'x') return;

    const raw = st.baseX + dx;
    let next = raw;
    if (raw > 0) {
      next = rubberband(raw, 60, 0.35);
    } else if (raw < -totalActionWidth) {
      next = -totalActionWidth - rubberband(Math.abs(raw) - totalActionWidth, 80, 0.4);
    }
    x.set(next);

    const now = performance.now();
    st.samples.push({ x: e.clientX, t: now });
    if (st.samples.length > 5) st.samples.shift();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (st.pointerId !== e.pointerId) return;
    st.pointerId = null;

    if (st.lockedAxis !== 'x') {
      st.lockedAxis = 'none';
      return;
    }
    st.lockedAxis = 'none';

    const samples = st.samples;
    let velocity = 0;
    if (samples.length >= 2) {
      const first = samples[0];
      const last = samples[samples.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.005) velocity = (last.x - first.x) / dt;
    }

    const current = x.get();
    const projected = current + ((velocity / 1000) * 0.992) / (1 - 0.992);

    if (projected < -totalActionWidth * 0.42 || velocity < -380) {
      if (!openRef.current) triggerHaptic(6);
      snapTo(-totalActionWidth, velocity);
    } else {
      snapTo(0, velocity);
    }
  };

  const handleRowClick = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (openRef.current) {
      snapTo(0);
      return;
    }
    onClick?.();
  };

  return (
    <div className="relative overflow-hidden">
      {/* Revealed behind-row actions */}
      <div
        className="absolute inset-y-0 right-0 flex items-stretch"
        style={{ width: `${totalActionWidth}px` }}
        aria-hidden="false"
      >
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.key}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerHaptic(8);
                snapTo(0);
                action.handler();
              }}
              style={{ backgroundColor: action.bg, width: `${ACTION_WIDTH}px` }}
              className="flex flex-col items-center justify-center gap-1 text-white text-[11px] font-semibold pressable-sm"
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* Foreground draggable surface */}
      <motion.div
        style={{ x, touchAction: 'pan-y' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={handleRowClick}
        className={`relative z-10 bg-surface cursor-pointer ${className}`}
      >
        {children}
      </motion.div>
    </div>
  );
});
