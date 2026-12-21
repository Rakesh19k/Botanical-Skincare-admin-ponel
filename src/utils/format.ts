import { OrderStatus, PaymentStatus, TrackingStep } from '../types';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatOrderDate(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatOrderTime(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatOrderDateTime(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const datePart = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

export function formatStepTimestamp(step: TrackingStep, orderPlacedAt?: string): string {
  // Always format exact ISO timestamp in user's local timezone when present
  if (step.at) {
    return formatOrderDateTime(step.at);
  }
  // If step is "Order placed" and we have order.placedAt, use exact order placement datetime
  if (
    step.status === 'Order placed' &&
    orderPlacedAt &&
    (step.completed || step.current)
  ) {
    return formatOrderDateTime(orderPlacedAt);
  }
  return step.timestamp || 'Pending';
}

export function downloadCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getOrderStatusBadgeClasses(status: OrderStatus): string {
  switch (status) {
    case 'Out for delivery':
    case 'Delivered':
      return 'bg-success-container text-on-success-container';
    case 'Packed & sealed':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    case 'Order placed':
      return 'bg-warning-container text-on-warning-container';
  }
}

export function getPaymentStatusBadgeClasses(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'bg-success-container text-on-success-container';
    case 'pending':
      return 'bg-warning-container text-on-warning-container';
    case 'failed':
      return 'bg-light-error-container text-light-on-error-container';
    case 'refunded':
      return 'bg-light-secondary-container text-light-on-secondary-container';
  }
}

export function getOrderActionLabel(status: OrderStatus): string {
  switch (status) {
    case 'Order placed':
      return 'Pack order';
    case 'Packed & sealed':
      return 'Dispatch';
    case 'Out for delivery':
      return 'Inspect';
    case 'Delivered':
      return 'Receipt';
  }
}

export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case 'Order placed':
      return 'Packed & sealed';
    case 'Packed & sealed':
      return 'Out for delivery';
    case 'Out for delivery':
      return 'Delivered';
    case 'Delivered':
      return null;
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
