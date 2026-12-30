import { motion } from 'framer-motion';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  className = '',
}: SegmentedControlProps<T>) {
  const pad = size === 'sm' ? 'py-1.5 px-2.5 text-[12px]' : 'py-2 px-3 text-[13px]';

  return (
    <div
      className={`inline-flex items-center p-1 rounded-2xl bg-surface-muted border border-hairline ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`relative flex-1 whitespace-nowrap font-semibold rounded-xl transition-colors ${pad} ${
              active ? 'text-ink-primary' : 'text-ink-secondary hover-surface'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', bounce: 0.12, duration: 0.3 }}
                className="absolute inset-0 rounded-xl bg-surface shadow-card border border-hairline"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
