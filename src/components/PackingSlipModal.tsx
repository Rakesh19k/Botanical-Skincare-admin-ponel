import { Printer, X } from 'lucide-react';
import { Order, Payment } from '../types';
import { formatINR, formatOrderDateTime } from '../utils/format';
import { VerdeaLogo } from './VerdeaLogo';

interface PackingSlipModalProps {
  isOpen: boolean;
  order: Order;
  payment?: Payment;
  hub: string;
  onClose: () => void;
}

export function PackingSlipModal({
  isOpen,
  order,
  payment,
  hub,
  onClose,
}: PackingSlipModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md glass-modal-backdrop backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="packing-slip-title"
        className="w-full max-w-xl rounded-xl liquid-glass-surface p-gutter-xl flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-gutter-md border-b glass-divider pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <VerdeaLogo size={24} />
              <span className="font-display text-headline-sm tracking-[0.22em] text-light-on-surface">
                VERDÉA
              </span>
            </div>
            <h2
              id="packing-slip-title"
              className="font-title text-title-lg text-light-on-surface mt-1"
            >
              Packing Slip · #{order.id}
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant">{hub}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close packing slip"
            className="no-print p-1.5 rounded-md text-light-on-surface-variant glass-nav-hover"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md text-left">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
              Ship To
            </span>
            <span className="font-title text-title-sm text-light-on-surface">
              {order.customerName}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {order.fullAddress || order.addressShort || 'Address on file'}
            </span>
            {order.customerPhone && (
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {order.customerPhone}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
              Order Details
            </span>
            <span className="font-body text-body-sm text-light-on-surface">
              Status: {order.status}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              Placed: {formatOrderDateTime(order.placedAt) || order.placedDate}
            </span>
            {payment && (
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Payment: {payment.label} ({payment.status})
              </span>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-md liquid-glass-subtle">
          <table className="w-full text-left border-collapse">
            <thead className="glass-table-head">
              <tr>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant">
                  Product
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant">
                  Size
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant text-right">
                  Qty
                </th>
                <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="glass-row-divide">
              {order.items.map((item) => (
                <tr key={`${item.productId}-${item.size}`}>
                  <td className="px-gutter-md py-2.5 font-body text-body-md text-light-on-surface">
                    {item.name}
                  </td>
                  <td className="px-gutter-md py-2.5 font-mono text-mono-sm text-light-on-surface-variant">
                    {item.size}
                  </td>
                  <td className="px-gutter-md py-2.5 font-body text-body-md text-light-on-surface text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-gutter-md py-2.5 font-body text-body-md text-light-on-surface text-right tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-gutter-sm border-t glass-divider gap-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant max-w-xs">
            Note: {order.internalNote || 'Standard botanical protective packaging.'}
          </span>
          <div className="text-right shrink-0">
            <span className="font-body text-body-sm text-light-on-surface-variant block">
              Shipping: {order.shipping === 0 ? 'Free' : formatINR(order.shipping)}
            </span>
            <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {formatINR(order.total)}
            </span>
          </div>
        </div>

        <div className="no-print flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t glass-divider">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-2.5 rounded-md liquid-glass-btn-secondary text-light-on-surface font-label text-label-md"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md liquid-glass-pill-active font-label text-label-md"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print slip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
