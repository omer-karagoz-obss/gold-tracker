import { AlertTriangle } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

interface ConfirmSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

export function ConfirmSheet({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Sil',
  cancelLabel = 'Vazgeç',
  destructive = true,
}: ConfirmSheetProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-sm"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl bg-surface-muted border border-hairline text-[15px] font-semibold text-ink-primary pressable hover-surface"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-3 rounded-2xl text-[15px] font-semibold text-white pressable hover-accent ${
              destructive ? 'bg-loss' : 'bg-bullion text-bullion-ink'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <div className="flex flex-col items-center text-center py-2">
        <div
          className={`h-12 w-12 rounded-2xl flex items-center justify-center mb-3.5 ${
            destructive ? 'bg-loss-soft text-loss' : 'bg-bullion-soft text-bullion'
          }`}
        >
          <AlertTriangle className="h-6 w-6" strokeWidth={2} />
        </div>
        <p className="text-[14.5px] leading-relaxed text-ink-secondary">{message}</p>
      </div>
    </BottomSheet>
  );
}
