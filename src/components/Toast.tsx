import { CheckCircle2, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-6 right-6 z-50 flex items-center gap-gutter-sm rounded-full bg-light-inverse-surface text-light-inverse-on-surface backdrop-blur-xl border glass-divider shadow-lg px-gutter-md py-3 max-w-sm"
    >
      <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
      <span className="font-body text-body-md">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-2 opacity-70 hover:opacity-100 shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
