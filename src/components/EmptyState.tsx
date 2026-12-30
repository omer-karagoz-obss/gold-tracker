import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="surface-card rounded-3xl px-6 py-12 text-center flex flex-col items-center">
      <div className="h-14 w-14 rounded-2xl bg-bullion-soft text-bullion flex items-center justify-center mb-4">
        <Icon className="h-7 w-7" strokeWidth={1.7} />
      </div>
      <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-ink-primary">
        {title}
      </h3>
      <p className="text-[14px] text-ink-secondary leading-relaxed mt-1.5 max-w-[280px]">
        {description}
      </p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-5 px-5 py-2.5 rounded-full bg-bullion text-bullion-ink text-[14px] font-semibold pressable hover-accent"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
