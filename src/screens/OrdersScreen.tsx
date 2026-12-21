import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { Download, Search, ArrowUpRight } from 'lucide-react';
import { ORDER_STATUS_SEQUENCE, Order, OrderStatus, Payment } from '../types';
import { fetchOrdersPage, PAGE_SIZE } from '../services/firestoreService';
import { Pagination } from '../components/Pagination';
import {
  downloadCSV,
  formatINR,
  formatOrderDate,
  formatOrderDateTime,
  formatOrderTime,
  getOrderActionLabel,
  getOrderStatusBadgeClasses,
  getPaymentStatusBadgeClasses,
} from '../utils/format';

interface OrdersScreenProps {
  orders: Order[];
  payments: Record<string, Payment>;
  loading: boolean;
  refreshTick?: number;
  onOrderAction: (order: Order) => void;
  onInspectOrder: (orderId: string) => void;
  onExportToast: (message: string) => void;
}

type StatusFilter = 'all' | OrderStatus;

export function OrdersScreen({
  orders,
  payments,
  loading,
  refreshTick = 0,
  onOrderAction,
  onInspectOrder,
  onExportToast,
}: OrdersScreenProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageOrders, setPageOrders] = useState<Order[]>([]);
  const [pageLoading, setPageLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalServerCount, setTotalServerCount] = useState(0);
  const cursorsRef = useRef<(QueryDocumentSnapshot | null)[]>([null]);

  const isSearching = searchQuery.trim().length > 0;

  const loadServerPage = useCallback(
    async (targetPage: number, status: StatusFilter, resetCursors = false) => {
      if (resetCursors) {
        cursorsRef.current = [null];
      }
      const cursor = cursorsRef.current[targetPage - 1] ?? null;
      setPageLoading(true);
      try {
        const res = await fetchOrdersPage({
          pageSize: PAGE_SIZE,
          cursor,
          status,
        });
        setPageOrders(res.items);
        setHasMore(res.hasMore);
        setTotalServerCount(res.totalCount);
        if (res.lastDoc) {
          cursorsRef.current[targetPage] = res.lastDoc;
        }
      } catch (err) {
        console.error('Failed to load orders page:', err);
      } finally {
        setPageLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setPage(1);
    void loadServerPage(1, statusFilter, true);
  }, [statusFilter, refreshTick, loadServerPage]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (!isSearching) {
      void loadServerPage(nextPage, statusFilter, false);
    }
  };

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: orders.length,
      'Order placed': 0,
      'Packed & sealed': 0,
      'Out for delivery': 0,
      Delivered: 0,
    };
    for (const order of orders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const totalOrderValue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime())
      .filter((order) => {
        if (statusFilter !== 'all' && order.status !== statusFilter) return false;
        if (!q) return true;
        return (
          order.id.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          (order.addressShort ?? '').toLowerCase().includes(q) ||
          (order.fullAddress ?? '').toLowerCase().includes(q) ||
          order.status.toLowerCase().includes(q) ||
          order.items.some((item) => item.name.toLowerCase().includes(q))
        );
      });
  }, [orders, statusFilter, searchQuery]);

  const displayedOrders = useMemo(() => {
    if (isSearching) {
      const start = (page - 1) * PAGE_SIZE;
      return filteredOrders.slice(start, start + PAGE_SIZE);
    }
    return pageOrders;
  }, [isSearching, filteredOrders, page, pageOrders]);

  const paginationTotal = isSearching ? filteredOrders.length : totalServerCount || statusCounts[statusFilter];
  const paginationHasMore = isSearching
    ? page * PAGE_SIZE < filteredOrders.length
    : hasMore;

  const handleExport = () => {
    downloadCSV(
      'verdea-orders.csv',
      ['Order ID', 'Date', 'Customer', 'Items', 'Payment', 'Status', 'Subtotal', 'Discount', 'Shipping', 'Total (INR)'],
      filteredOrders.map((o) => {
        const pay = payments[o.id];
        return [
          `#${o.id}`,
          formatOrderDateTime(o.placedAt) || o.placedDate,
          o.customerName,
          o.items.map((i) => `${i.name} (${i.size}) x${i.quantity}`).join('; '),
          pay ? `${pay.method.toUpperCase()} (${pay.status})` : '—',
          o.status,
          o.subtotal,
          o.discount,
          o.shipping,
          o.total,
        ];
      })
    );
    onExportToast(`Exported ${filteredOrders.length} orders to CSV`);
  };

  return (
    <main className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Orders
            </h1>
            <span className="px-2.5 py-0.5 rounded-full liquid-glass-subtle font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Browse every customer order, update fulfillment stages, or open full order details.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-lg whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            All Orders
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : orders.length}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {formatINR(totalOrderValue)} gross value
          </span>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            Order Placed
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : statusCounts['Order placed']}
          </p>
          <span className="font-body text-body-sm text-warning">
            Needs packing
          </span>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            Packed &amp; Dispatched
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading
              ? '—'
              : statusCounts['Packed & sealed'] + statusCounts['Out for delivery']}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {statusCounts['Out for delivery']} out for delivery
          </span>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-xs">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            Delivered
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : statusCounts.Delivered}
          </p>
          <span className="font-body text-body-sm text-success">
            Completed fulfillment
          </span>
        </article>
      </section>

      {/* Filter Pills + Full Orders List Table */}
      <section className="rounded-xl liquid-glass-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="group"
            aria-label="Filter orders by status"
          >
            {(['all', ...ORDER_STATUS_SEQUENCE] as StatusFilter[]).map((status) => {
              const active = statusFilter === status;
              const label = status === 'all' ? 'All' : status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 px-gutter-md py-2 rounded-full font-label text-label-sm transition-all duration-state-change whitespace-nowrap shrink-0 ${
                    active
                      ? 'liquid-glass-pill-active'
                      : 'liquid-glass-btn-secondary text-light-on-surface'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/20 text-current'
                        : 'bg-light-secondary-container text-light-on-secondary-container'
                    }`}
                  >
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="w-full sm:w-72">
            <label className="relative flex items-center">
              <span className="sr-only">Search orders</span>
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, customer, product..."
                className="w-full rounded-full liquid-glass-input pl-10 pr-gutter-md py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant"
              />
            </label>
          </div>
        </div>

        <div className="w-full overflow-x-auto rounded-lg liquid-glass-subtle">
          <table className="w-full text-left border-collapse">
            <thead className="glass-table-head">
              <tr>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Order ID
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Date
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Customer
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Items
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Payment
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Status
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Total
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="glass-row-divide">
              {displayedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-gutter-md py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    {loading || pageLoading ? 'Loading orders...' : 'No orders match the current filter.'}
                  </td>
                </tr>
              ) : (
                displayedOrders.map((order) => {
                  const payment = payments[order.id];
                  const unitsCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => onInspectOrder(order.id)}
                      className="glass-row-hover cursor-pointer transition-colors duration-state-change"
                    >
                      <td className="px-gutter-md py-3.5 font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectOrder(order.id);
                          }}
                          className="inline-flex items-center gap-1 hover:text-light-primary hover:underline"
                        >
                          <span>#{order.id}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                        </button>
                      </td>
                      <td className="px-gutter-md py-3.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="text-light-on-surface">
                            {formatOrderDate(order.placedAt) || order.placedDate}
                          </span>
                          <span className="text-[11px] opacity-80">
                            {formatOrderTime(order.placedAt) || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-title text-title-sm text-light-on-surface">
                            {order.customerName}
                          </span>
                          {order.addressShort && (
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              {order.addressShort}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-sm text-light-on-surface-variant max-w-xs">
                        <span className="line-clamp-2">
                          {order.items
                            .map((i) => (i.quantity > 1 ? `${i.name} (x${i.quantity})` : i.name))
                            .join(', ')}
                        </span>
                        <span className="font-mono text-[11px] text-light-on-surface-variant/80 tabular-nums">
                          {unitsCount} {unitsCount === 1 ? 'unit' : 'units'}
                        </span>
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap">
                        {payment ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="font-mono text-mono-sm text-light-on-surface uppercase">
                              {payment.method}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-label text-[11px] capitalize ${getPaymentStatusBadgeClasses(
                                payment.status
                              )}`}
                            >
                              {payment.status}
                            </span>
                          </div>
                        ) : (
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-gutter-md py-3.5 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${getOrderStatusBadgeClasses(
                            order.status
                          )}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                        {formatINR(order.total)}
                      </td>
                      <td className="px-gutter-md py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-gutter-sm">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOrderAction(order);
                            }}
                            className="px-3 py-1 rounded-full liquid-glass-btn-secondary font-label text-label-sm text-light-primary whitespace-nowrap"
                          >
                            {getOrderActionLabel(order.status)}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          itemCount={displayedOrders.length}
          totalCount={paginationTotal}
          itemLabel="orders"
          hasMore={paginationHasMore}
          loading={pageLoading}
          onPageChange={handlePageChange}
        />
      </section>
    </main>
  );
}
