import { useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Circle, Clock, Printer } from 'lucide-react';
import {
  LOW_STOCK_THRESHOLD,
  ORDER_STATUS_SEQUENCE,
  Order,
  OrderStatus,
  OrderTracking,
  Payment,
  PaymentStatus,
  Product,
  UserProfile,
} from '../types';
import { CustomerAvatar } from '../components/CustomerAvatar';
import { PackingSlipModal } from '../components/PackingSlipModal';
import {
  formatINR,
  formatOrderDateTime,
  formatStepTimestamp,
  getInitials,
  getNextOrderStatus,
  getOrderStatusBadgeClasses,
  getPaymentStatusBadgeClasses,
} from '../utils/format';

interface OrderInspectionScreenProps {
  order: Order;
  customer: UserProfile | undefined;
  customerOrdersCount: number;
  customerLifetimeSpend: number;
  tracking: OrderTracking | undefined;
  payment: Payment | undefined;
  products: Product[];
  hub: string;
  onBack: () => void;
  onViewCustomerDirectory: () => void;
  onUpdateOrderStatus: (order: Order, nextStatus: OrderStatus) => Promise<void>;
  onUpdatePaymentStatus: (paymentId: string, status: PaymentStatus) => Promise<void>;
  onSaveNote: (orderId: string, note: string) => Promise<void>;
}

export function OrderInspectionScreen({
  order,
  customer,
  customerOrdersCount,
  customerLifetimeSpend,
  tracking,
  payment,
  products,
  hub,
  onBack,
  onViewCustomerDirectory,
  onUpdateOrderStatus,
  onUpdatePaymentStatus,
  onSaveNote,
}: OrderInspectionScreenProps) {
  const [noteDraft, setNoteDraft] = useState(order.internalNote ?? '');
  const [noteSaved, setNoteSaved] = useState(false);
  const [slipOpen, setSlipOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    setNoteDraft(order.internalNote ?? '');
    setNoteSaved(false);
  }, [order.id, order.internalNote]);

  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const nextStatus = getNextOrderStatus(order.status);

  const primaryButtonLabel = (() => {
    switch (order.status) {
      case 'Order placed':
        return 'Mark Packed & sealed';
      case 'Packed & sealed':
        return 'Mark Out for delivery';
      case 'Out for delivery':
        return 'Mark as Delivered';
      case 'Delivered':
        return 'Delivered';
    }
  })();

  const handleAdvanceStatus = async () => {
    if (!nextStatus) return;
    setUpdatingStatus(true);
    try {
      await onUpdateOrderStatus(order, nextStatus);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNote = async () => {
    await onSaveNote(order.id, noteDraft);
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  };

  const trackingSteps =
    tracking?.steps ??
    ORDER_STATUS_SEQUENCE.map((status) => {
      const orderIdx = ORDER_STATUS_SEQUENCE.indexOf(order.status);
      const stepIdx = ORDER_STATUS_SEQUENCE.indexOf(status);
      const isPlaced = status === 'Order placed';
      return {
        status,
        timestamp:
          isPlaced && order.placedAt
            ? formatOrderDateTime(order.placedAt)
            : status === order.status
              ? 'Current'
              : 'Pending',
        at: isPlaced && order.placedAt ? order.placedAt : undefined,
        completed: order.status === 'Delivered' ? true : stepIdx < orderIdx,
        current: order.status === 'Delivered' ? false : stepIdx === orderIdx,
      };
    });

  return (
    <main className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
      {/* Contextual Back & Order Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={onBack}
            className="no-print inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface w-fit transition-colors duration-state-change"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Orders</span>
          </button>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              Order #{order.id}
            </h1>
            <span
              className={`px-3 py-1 rounded-full font-label text-label-sm ${getOrderStatusBadgeClasses(
                order.status
              )}`}
            >
              {order.status}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
            Placed {formatOrderDateTime(order.placedAt) || order.placedDate}
            {tracking ? ` · ${tracking.carrier} ${tracking.trackingNumber}` : ''}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setSlipOpen(true)}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-lg whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Packing slip</span>
          </button>

          <button
            type="button"
            disabled={!nextStatus || updatingStatus}
            onClick={handleAdvanceStatus}
            className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full font-label text-label-lg transition-opacity duration-state-change whitespace-nowrap shrink-0 ${
              !nextStatus
                ? 'liquid-glass-subtle text-light-on-surface-variant cursor-not-allowed'
                : 'liquid-glass-pill-active hover:opacity-95 disabled:opacity-60'
            }`}
          >
            <span>{updatingStatus ? 'Updating...' : primaryButtonLabel}</span>
          </button>
        </div>
      </header>

      {/* 12-Column Inspection Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 8 Columns: Line Items & Fulfillment Log */}
        <div className="xl:col-span-8 flex flex-col gap-gutter-lg">
          {/* Line Items & Stock Impact */}
          <section className="rounded-xl liquid-glass-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Line items &amp; inventory impact
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                {order.items.length} {order.items.length === 1 ? 'SKU' : 'SKUs'} · {totalUnits}{' '}
                {totalUnits === 1 ? 'unit' : 'units'}
              </span>
            </div>

            <div className="w-full overflow-x-auto rounded-lg liquid-glass-subtle">
              <table className="w-full text-left border-collapse">
                <thead className="glass-table-head">
                  <tr>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                      SKU
                    </th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                      Product
                    </th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                      Qty
                    </th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                      Stock left
                    </th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="glass-row-divide">
                  {order.items.map((line) => {
                    const prod = products.find((p) => p.id === line.productId);
                    const variant = prod?.sizes.find((s) => s.label === line.size);
                    const skuCode = variant?.sku ?? line.productId;
                    const stockLeft = variant?.stock ?? prod?.stock ?? 0;
                    const isLow = stockLeft < LOW_STOCK_THRESHOLD;
                    return (
                      <tr
                        key={`${line.productId}-${line.size}`}
                        className="glass-row-hover transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-3.5 font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                          {skuCode}
                        </td>
                        <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface whitespace-nowrap">
                          {line.name} ({line.size})
                        </td>
                        <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                          {line.quantity}
                        </td>
                        <td
                          className={`px-gutter-md py-3.5 font-mono text-mono-sm text-right tabular-nums whitespace-nowrap ${
                            isLow ? 'text-warning' : 'text-success'
                          }`}
                        >
                          {stockLeft} units
                        </td>
                        <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                          {formatINR(line.unitPrice * line.quantity)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t glass-divider items-end">
              <div className="flex items-center justify-between w-64">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Subtotal
                </span>
                <span className="font-body text-body-md text-light-on-surface tabular-nums">
                  {formatINR(order.subtotal)}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex items-center justify-between w-64">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    Discount {order.promoCode ? `(${order.promoCode})` : ''}
                  </span>
                  <span className="font-body text-body-md text-success tabular-nums">
                    -{formatINR(order.discount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between w-64">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Shipping
                </span>
                <span
                  className={`font-label text-label-md ${
                    order.shipping === 0 ? 'text-success' : 'text-light-on-surface tabular-nums'
                  }`}
                >
                  {order.shipping === 0 ? 'Free' : formatINR(order.shipping)}
                </span>
              </div>
              <div className="flex items-center justify-between w-64 pt-gutter-xs border-t glass-divider">
                <span className="font-title text-title-lg text-light-on-surface">Total Paid</span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {formatINR(order.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Fulfillment Tracking Timeline */}
          <section className="rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Order tracking &amp; fulfillment
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {order.etaText}
              </span>
            </div>

            <div className="flex flex-col glass-row-divide">
              {trackingSteps.map((step) => {
                const displayTimestamp = formatStepTimestamp(step, order.placedAt);
                return (
                  <div
                    key={step.status}
                    className="flex flex-wrap items-center justify-between gap-gutter-md py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-gutter-sm">
                      {step.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                      ) : step.current ? (
                        <Clock className="w-4 h-4 text-light-primary shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle
                          className="w-4 h-4 text-light-on-surface-variant/45 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          step.completed || step.current
                            ? getOrderStatusBadgeClasses(step.status)
                            : 'liquid-glass-subtle text-light-on-surface-variant'
                        }`}
                      >
                        {step.status}
                      </span>
                      {step.current && (
                        <span className="font-body text-body-sm text-light-primary">Current</span>
                      )}
                    </div>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        step.completed || step.current
                          ? 'text-light-on-surface'
                          : 'text-light-on-surface-variant/75'
                      }`}
                    >
                      {displayTimestamp}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Customer, Payment & Fulfillment Note */}
        <div className="xl:col-span-4 flex flex-col gap-gutter-lg">
          <section className="rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface">Customer</h2>
              <button
                type="button"
                onClick={onViewCustomerDirectory}
                className="no-print font-label text-label-md text-light-primary hover:underline"
              >
                View profile
              </button>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <CustomerAvatar
                name={customer?.name ?? order.customerName}
                initials={getInitials(customer?.name ?? order.customerName)}
                avatarUrl={customer?.avatar?.startsWith('http') ? customer.avatar : undefined}
                sizeClass="w-11 h-11"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-light-on-surface truncate">
                  {customer?.name ?? order.customerName}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {customerOrdersCount} {customerOrdersCount === 1 ? 'order' : 'orders'} ·{' '}
                  {formatINR(customerLifetimeSpend)} lifetime
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t glass-divider">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                Contact
              </span>
              {customer?.email && (
                <span className="font-body text-body-md text-light-on-surface break-all">
                  {customer.email}
                </span>
              )}
              {(order.customerPhone || customer?.phone) && (
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {order.customerPhone || customer?.phone}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t glass-divider">
              <span className="font-label text-label-sm text-light-on-surface-variant uppercase">
                Shipping Address
              </span>
              <p className="font-body text-body-md text-light-on-surface text-pretty">
                {order.fullAddress || order.addressShort || 'Address on file'}
              </p>
            </div>
          </section>

          {payment && (
            <section className="rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-lg text-light-on-surface">Payment</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-sm capitalize ${getPaymentStatusBadgeClasses(
                    payment.status
                  )}`}
                >
                  {payment.status}
                </span>
              </div>
              <span className="font-body text-body-md text-light-on-surface">
                {payment.label} ({payment.method.toUpperCase()})
              </span>
              {payment.gatewayRef && (
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {payment.gatewayRef}
                </span>
              )}
              <label className="no-print flex flex-col gap-gutter-xs pt-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Update payment status
                </span>
                <select
                  value={payment.status}
                  onChange={(e) =>
                    onUpdatePaymentStatus(payment.id, e.target.value as PaymentStatus)
                  }
                  className="w-full rounded-md liquid-glass-input px-gutter-sm py-2 font-body text-body-md text-light-on-surface"
                >
                  <option value="pending">pending</option>
                  <option value="paid">paid</option>
                  <option value="failed">failed</option>
                  <option value="refunded">refunded</option>
                </select>
              </label>
            </section>
          )}

          <section className="no-print rounded-xl liquid-glass-card p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-title text-title-lg text-light-on-surface">Fulfillment note</h2>
            <label className="flex flex-col gap-gutter-xs">
              <span className="sr-only">Internal fulfillment note</span>
              <textarea
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Add packing instructions or courier remarks..."
                className="w-full rounded-md liquid-glass-input p-gutter-sm font-body text-body-md text-light-on-surface"
              />
            </label>
            <button
              type="button"
              onClick={handleSaveNote}
              className={`w-full inline-flex items-center justify-center gap-gutter-xs py-2.5 rounded-full font-label text-label-md transition-all duration-state-change ${
                noteSaved
                  ? 'bg-success-container text-on-success-container'
                  : 'liquid-glass-btn-secondary text-light-on-secondary-container'
              }`}
            >
              {noteSaved && <Check className="w-4 h-4" aria-hidden="true" />}
              <span>{noteSaved ? 'Internal note saved' : 'Save internal note'}</span>
            </button>
          </section>
        </div>
      </div>

      <PackingSlipModal
        isOpen={slipOpen}
        order={order}
        payment={payment}
        hub={hub}
        onClose={() => setSlipOpen(false)}
      />
    </main>
  );
}
