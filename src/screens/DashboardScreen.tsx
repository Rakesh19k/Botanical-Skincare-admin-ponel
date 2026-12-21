import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  Download,
  Plus,
  Search,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import {
  DashboardTab,
  LOW_STOCK_THRESHOLD,
  Order,
  Product,
  UserProfile,
} from '../types';
import {
  fetchOrdersPage,
  fetchProductsPage,
  PAGE_SIZE,
} from '../services/firestoreService';
import { Pagination } from '../components/Pagination';
import {
  downloadCSV,
  formatINR,
  getOrderActionLabel,
  getOrderStatusBadgeClasses,
} from '../utils/format';

interface DashboardScreenProps {
  orders: Order[];
  products: Product[];
  users: UserProfile[];
  loading: boolean;
  refreshTick?: number;
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  onRestockVariant: (product: Product, sku: string, quantity: number) => void;
  onOpenRestockModal: () => void;
  onOpenAddProductModal: () => void;
  onOrderAction: (order: Order) => void;
  onInspectOrder: (orderId: string) => void;
  onViewAllOrders: () => void;
  onExportToast: (label: string) => void;
}

function ProductThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className="w-9 h-9 rounded-lg liquid-glass-subtle flex items-center justify-center font-headline text-label-md text-light-primary shrink-0"
      >
        {alt.trim().charAt(0).toUpperCase() || 'V'}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-9 h-9 rounded-lg object-cover border border-black/5 dark:border-white/10 shrink-0"
    />
  );
}

export function DashboardScreen({
  orders,
  products,
  users,
  loading,
  refreshTick = 0,
  activeTab,
  onTabChange,
  onRestockVariant,
  onOpenRestockModal,
  onOpenAddProductModal,
  onOrderAction,
  onInspectOrder,
  onViewAllOrders,
  onExportToast,
}: DashboardScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredOrderId, setHoveredOrderId] = useState<string | null>(null);
  const [restockingSku, setRestockingSku] = useState<string | null>(null);

  // Server-side paginated state for Recent Orders (15 / page)
  const [ordersPage, setOrdersPage] = useState(1);
  const [serverOrders, setServerOrders] = useState<Order[]>([]);
  const [ordersPageLoading, setOrdersPageLoading] = useState(false);
  const [ordersHasMore, setOrdersHasMore] = useState(false);
  const [ordersServerTotal, setOrdersServerTotal] = useState(0);
  const orderCursorsRef = useRef<(QueryDocumentSnapshot | null)[]>([null]);

  // Server-side cursor batch state for Inventory Catalog (15 SKU rows / page)
  const [invPage, setInvPage] = useState(1);
  const [bufferedProducts, setBufferedProducts] = useState<Product[]>([]);
  const [invPageLoading, setInvPageLoading] = useState(false);
  const [productsHasMore, setProductsHasMore] = useState(false);
  const [productsServerTotal, setProductsServerTotal] = useState(0);
  const productCursorRef = useRef<QueryDocumentSnapshot | null>(null);
  const bufferedProductsRef = useRef<Product[]>([]);

  const loadOrdersServerPage = useCallback(
    async (targetPage: number, reset = false) => {
      if (reset) {
        orderCursorsRef.current = [null];
      }
      const cursor = orderCursorsRef.current[targetPage - 1] ?? null;
      setOrdersPageLoading(true);
      try {
        const res = await fetchOrdersPage({ pageSize: PAGE_SIZE, cursor });
        setServerOrders(res.items);
        setOrdersHasMore(res.hasMore);
        setOrdersServerTotal(res.totalCount);
        if (res.lastDoc) {
          orderCursorsRef.current[targetPage] = res.lastDoc;
        }
      } catch (err) {
        console.error('Failed to load dashboard orders page:', err);
      } finally {
        setOrdersPageLoading(false);
      }
    },
    []
  );

  const fetchMoreProductsIfNeeded = useCallback(
    async (targetPage: number, reset = false) => {
      if (reset) {
        bufferedProductsRef.current = [];
        productCursorRef.current = null;
        setBufferedProducts([]);
      }
      const neededSkus = targetPage * PAGE_SIZE;
      let currentProds = reset ? [] : [...bufferedProductsRef.current];
      let currentSkusCount = currentProds.reduce((sum, p) => sum + p.sizes.length, 0);
      let cursor = productCursorRef.current;
      let more = reset ? true : productsHasMore;

      if (!reset && currentSkusCount >= neededSkus) {
        return;
      }

      setInvPageLoading(true);
      try {
        while (currentSkusCount < neededSkus && more) {
          const res = await fetchProductsPage({ pageSize: PAGE_SIZE, cursor });
          const seenIds = new Set(currentProds.map((p) => p.id));
          const uniqueNew = res.items.filter((p) => !seenIds.has(p.id));
          currentProds = [...currentProds, ...uniqueNew];
          currentSkusCount = currentProds.reduce((sum, p) => sum + p.sizes.length, 0);
          cursor = res.lastDoc;
          more = res.hasMore;
          setProductsServerTotal(res.totalCount);
          setProductsHasMore(more);
          productCursorRef.current = cursor;
          if (res.items.length === 0) break;
        }
        bufferedProductsRef.current = currentProds;
        setBufferedProducts(currentProds);
      } catch (err) {
        console.error('Failed to load dashboard products page:', err);
      } finally {
        setInvPageLoading(false);
      }
    },
    [productsHasMore]
  );

  useEffect(() => {
    setOrdersPage(1);
    void loadOrdersServerPage(1, true);
  }, [refreshTick, loadOrdersServerPage]);

  useEffect(() => {
    setInvPage(1);
    void fetchMoreProductsIfNeeded(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick]);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered').length,
    [orders]
  );

  const lowStockVariants = useMemo(
    () =>
      products.flatMap((product) =>
        product.sizes
          .filter((size) => size.stock < LOW_STOCK_THRESHOLD)
          .map((size) => ({ product, size }))
      ),
    [products]
  );

  // Dynamic revenue bars from live Firestore orders (latest up to 7 orders or grouped by date)
  const revenueBars = useMemo(() => {
    const grouped = new Map<string, { label: string; amount: number; count: number }>();
    const sorted = [...orders].sort(
      (a, b) => new Date(a.placedAt).getTime() - new Date(b.placedAt).getTime()
    );
    for (const order of sorted) {
      const key = order.shortDate || order.placedDate;
      const prev = grouped.get(key) ?? { label: key, amount: 0, count: 0 };
      grouped.set(key, {
        label: key,
        amount: prev.amount + order.total,
        count: prev.count + 1,
      });
    }
    const entries = Array.from(grouped.values()).slice(-7);
    const maxAmount = Math.max(...entries.map((e) => e.amount), 1);
    return entries.map((entry, idx) => ({
      ...entry,
      heightPct: Math.max(18, Math.round((entry.amount / maxAmount) * 92)),
      isLatest: idx === entries.length - 1,
    }));
  }, [orders]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    const sorted = [...orders].sort(
      (a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
    );
    if (!normalizedQuery) return sorted;
    return sorted.filter(
      (order) =>
        order.id.toLowerCase().includes(normalizedQuery) ||
        order.customerName.toLowerCase().includes(normalizedQuery) ||
        order.status.toLowerCase().includes(normalizedQuery) ||
        order.items.some((item) => item.name.toLowerCase().includes(normalizedQuery))
    );
  }, [orders, normalizedQuery]);

  const flattenedSkus = useMemo(() => {
    const rows = products.flatMap((product) =>
      product.sizes.map((size) => ({
        product,
        sku: size.sku,
        name: `${product.name} (${size.label})`,
        category: product.categoryId,
        stock: size.stock,
        price: size.price,
      }))
    );
    if (!normalizedQuery) return rows;
    return rows.filter(
      (row) =>
        row.sku.toLowerCase().includes(normalizedQuery) ||
        row.name.toLowerCase().includes(normalizedQuery) ||
        row.category.toLowerCase().includes(normalizedQuery)
    );
  }, [products, normalizedQuery]);

  const isSearching = normalizedQuery.length > 0;

  const displayedOrders = useMemo(() => {
    if (isSearching) {
      const start = (ordersPage - 1) * PAGE_SIZE;
      return filteredOrders.slice(start, start + PAGE_SIZE);
    }
    return serverOrders;
  }, [isSearching, filteredOrders, ordersPage, serverOrders]);

  const bufferedSkuRows = useMemo(() => {
    return bufferedProducts.flatMap((product) =>
      product.sizes.map((size) => ({
        product,
        sku: size.sku,
        name: `${product.name} (${size.label})`,
        category: product.categoryId,
        stock: size.stock,
        price: size.price,
      }))
    );
  }, [bufferedProducts]);

  const displayedSkus = useMemo(() => {
    if (isSearching) {
      const start = (invPage - 1) * PAGE_SIZE;
      return flattenedSkus.slice(start, start + PAGE_SIZE);
    }
    const start = (invPage - 1) * PAGE_SIZE;
    return bufferedSkuRows.slice(start, start + PAGE_SIZE);
  }, [isSearching, flattenedSkus, invPage, bufferedSkuRows]);

  const totalAllSkusCount = useMemo(
    () => products.reduce((sum, p) => sum + p.sizes.length, 0),
    [products]
  );

  const ordersPaginationTotal = isSearching
    ? filteredOrders.length
    : ordersServerTotal || orders.length;
  const ordersPaginationHasMore = isSearching
    ? ordersPage * PAGE_SIZE < filteredOrders.length
    : ordersHasMore;

  const invPaginationTotal = isSearching
    ? flattenedSkus.length
    : Math.max(totalAllSkusCount, bufferedSkuRows.length, productsServerTotal);
  const invPaginationHasMore = isSearching
    ? invPage * PAGE_SIZE < flattenedSkus.length
    : invPage * PAGE_SIZE < bufferedSkuRows.length || productsHasMore;

  const handleOrdersPageChange = (nextPage: number) => {
    setOrdersPage(nextPage);
    if (!isSearching) {
      void loadOrdersServerPage(nextPage, false);
    }
  };

  const handleInvPageChange = (nextPage: number) => {
    setInvPage(nextPage);
    if (!isSearching) {
      void fetchMoreProductsIfNeeded(nextPage, false);
    }
  };

  const handleQuickRestock = async (product: Product, sku: string) => {
    setRestockingSku(sku);
    try {
      await onRestockVariant(product, sku, 50);
    } finally {
      setRestockingSku(null);
    }
  };

  const handleExportCSV = () => {
    if (activeTab === 'orders') {
      downloadCSV(
        'verdea-orders.csv',
        ['Order ID', 'Customer', 'Items', 'Status', 'Subtotal', 'Discount', 'Shipping', 'Total (INR)', 'Placed At'],
        filteredOrders.map((o) => [
          `#${o.id}`,
          o.customerName,
          o.items.map((i) => `${i.name} (${i.size}) x${i.quantity}`).join('; '),
          o.status,
          o.subtotal,
          o.discount,
          o.shipping,
          o.total,
          o.placedDate,
        ])
      );
      onExportToast(`Exported ${filteredOrders.length} orders to CSV`);
    } else {
      downloadCSV(
        'verdea-inventory.csv',
        ['SKU', 'Product', 'Category', 'Status', 'Stock', 'Price (INR)'],
        flattenedSkus.map((i) => [
          i.sku,
          i.name,
          i.category,
          i.stock < LOW_STOCK_THRESHOLD ? 'Low Stock' : 'In Stock',
          i.stock,
          i.price,
        ])
      );
      onExportToast(`Exported ${flattenedSkus.length} SKUs to CSV`);
    }
  };

  const todayDateLabel = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <main className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Operations Overview
            </h1>
            <span className="px-2.5 py-0.5 rounded-full liquid-glass-subtle font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {todayDateLabel}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Live order fulfillment, revenue trends, and botanical SKU stock levels from Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={activeTab === 'inventory' ? onOpenAddProductModal : onOpenRestockModal}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-full liquid-glass-pill-active font-label text-label-lg hover:opacity-95 transition-opacity duration-state-change whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{activeTab === 'inventory' ? 'Add product' : 'Restock SKU'}</span>
          </button>
        </div>
      </header>

      {/* 4-Column KPI Row (100% Live from Firestore) */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch"
      >
        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Total Revenue
            </h2>
            <TrendingUp className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : formatINR(totalRevenue)}
            </p>
            <p className="font-body text-body-sm text-success tabular-nums">
              {orders.length} total {orders.length === 1 ? 'order' : 'orders'}
            </p>
          </div>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Pending Orders
            </h2>
            <Truck className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : pendingOrdersCount}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {orders.filter((o) => o.status === 'Order placed').length} awaiting packing
            </p>
          </div>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Low Stock SKUs
            </h2>
            <AlertTriangle
              className={`w-[18px] h-[18px] ${
                lowStockVariants.length > 0 ? 'text-warning' : 'text-success'
              }`}
              aria-hidden="true"
            />
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : lowStockVariants.length}
            </p>
            <p
              className={`font-body text-body-sm tabular-nums ${
                lowStockVariants.length > 0 ? 'text-warning' : 'text-success'
              }`}
            >
              {lowStockVariants.length > 0
                ? `Below ${LOW_STOCK_THRESHOLD}-unit threshold`
                : 'All variants above threshold'}
            </p>
          </div>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">
              Registered Shoppers
            </h2>
            <Users className="w-[18px] h-[18px] text-light-primary" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : users.length}
            </p>
            <p className="font-body text-body-sm text-success tabular-nums">
              {users.filter((u) => u.isActive).length} active accounts
            </p>
          </div>
        </article>
      </section>

      {/* Revenue Chart + Low Stock Alerts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-stretch">
        {/* Live Order Revenue Chart */}
        <article className="xl:col-span-7 rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-lg">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Revenue by Order Date
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                Aggregated directly from live Firestore orders
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full liquid-glass-subtle font-mono text-mono-sm text-light-primary tabular-nums">
              {formatINR(totalRevenue)} total
            </span>
          </header>

          {revenueBars.length === 0 ? (
            <div className="h-48 flex items-center justify-center font-body text-body-md text-light-on-surface-variant">
              No orders recorded yet.
            </div>
          ) : (
            <div className="flex items-end justify-around gap-gutter-md h-52 pt-gutter-md">
              {revenueBars.map((point) => {
                const isHovered = hoveredOrderId === point.label;
                return (
                  <div
                    key={point.label}
                    onMouseEnter={() => setHoveredOrderId(point.label)}
                    onMouseLeave={() => setHoveredOrderId(null)}
                    className="relative flex-1 max-w-20 flex flex-col items-center gap-gutter-xs h-full justify-end group"
                  >
                    {isHovered && (
                      <div className="absolute -top-9 z-10 whitespace-nowrap rounded-full bg-light-inverse-surface backdrop-blur-md text-light-inverse-on-surface px-2.5 py-1 font-mono text-[11px] tabular-nums shadow-md pointer-events-none">
                        {formatINR(point.amount)} · {point.count}{' '}
                        {point.count === 1 ? 'order' : 'orders'}
                      </div>
                    )}
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        point.isLatest
                          ? 'text-light-primary'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {formatINR(point.amount)}
                    </span>
                    <div
                      className={`w-full max-w-12 rounded-t-xl transition-transform duration-state-change group-hover:scale-y-[1.03] origin-bottom ${
                        point.isLatest ? 'liquid-bar-active' : 'liquid-bar'
                      }`}
                      style={{ height: `${point.heightPct}%` }}
                    />
                    <span
                      className={`font-label text-label-sm whitespace-nowrap ${
                        point.isLatest
                          ? 'text-light-primary'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {point.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        {/* Low Stock Alerts */}
        <article className="xl:col-span-5 rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface">Low Stock Alerts</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm tabular-nums backdrop-blur-sm ${
                lowStockVariants.length > 0
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              {lowStockVariants.length} {lowStockVariants.length === 1 ? 'SKU' : 'SKUs'}
            </span>
          </header>

          {lowStockVariants.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-gutter-xl text-center gap-gutter-xs">
              <p className="font-title text-title-md text-success">All SKUs well stocked</p>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-xs">
                Every botanical product variant is above the {LOW_STOCK_THRESHOLD}-unit threshold.
              </p>
            </div>
          ) : (
            <div className="flex flex-col glass-row-divide">
              {lowStockVariants.map(({ product, size }) => {
                const busy = restockingSku === size.sku;
                return (
                  <div
                    key={size.sku}
                    className="py-3 flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-sm text-light-on-surface truncate">
                        {product.name} · {size.label}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {size.sku} · {size.stock} units left
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleQuickRestock(product, size.sku)}
                      className="px-3 py-1.5 rounded-full liquid-glass-btn-secondary text-light-on-secondary-container font-label text-label-sm disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {busy ? 'Saving...' : 'Restock +50'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>

      {/* Orders & Inventory Management Table */}
      <section
        id="queue-section"
        className="rounded-xl liquid-glass-surface p-gutter-lg flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm" role="tablist" aria-label="Queue view">
            <button
              role="tab"
              aria-selected={activeTab === 'orders'}
              type="button"
              onClick={() => onTabChange('orders')}
              className={`px-gutter-md py-2 rounded-full font-label text-label-md transition-all duration-state-change whitespace-nowrap shrink-0 ${
                activeTab === 'orders'
                  ? 'liquid-glass-pill-active'
                  : 'liquid-glass-btn-secondary text-light-on-surface'
              }`}
            >
              Recent Orders
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'inventory'}
              type="button"
              onClick={() => onTabChange('inventory')}
              className={`px-gutter-md py-2 rounded-full font-label text-label-md transition-all duration-state-change whitespace-nowrap shrink-0 ${
                activeTab === 'inventory'
                  ? 'liquid-glass-pill-active'
                  : 'liquid-glass-btn-secondary text-light-on-surface'
              }`}
            >
              Inventory Catalog
            </button>
            <button
              type="button"
              onClick={onViewAllOrders}
              className="ml-1 font-label text-label-sm text-light-primary hover:underline whitespace-nowrap shrink-0"
            >
              View all orders →
            </button>
          </div>

          <div className="w-full sm:w-72">
            <label className="relative flex items-center">
              <span className="sr-only">Search orders or SKUs</span>
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setOrdersPage(1);
                  setInvPage(1);
                }}
                placeholder="Filter by order ID, customer, SKU..."
                className="w-full rounded-full liquid-glass-input pl-10 pr-gutter-md py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant"
              />
            </label>
          </div>
        </div>

        {/* Orders Table */}
        {activeTab === 'orders' ? (
          <>
          <div className="w-full overflow-x-auto rounded-lg liquid-glass-subtle">
            <table className="w-full text-left border-collapse">
              <thead className="glass-table-head">
                <tr>
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                    Order ID
                  </th>
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                    Customer
                  </th>
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                    Items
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
                      colSpan={6}
                      className="px-gutter-md py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                    >
                      {loading || ordersPageLoading ? 'Loading orders...' : 'No orders found.'}
                    </td>
                  </tr>
                ) : (
                  displayedOrders.map((order) => (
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
                          className="hover:text-light-primary hover:underline"
                        >
                          #{order.id}
                        </button>
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface whitespace-nowrap">
                        {order.customerName}
                      </td>
                      <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface-variant">
                        {order.items
                          .map((i) => (i.quantity > 1 ? `${i.name} (x${i.quantity})` : i.name))
                          .join(', ')}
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
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOrderAction(order);
                          }}
                          className="font-label text-label-md text-light-primary hover:underline"
                        >
                          {getOrderActionLabel(order.status)}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={ordersPage}
            pageSize={PAGE_SIZE}
            itemCount={displayedOrders.length}
            totalCount={ordersPaginationTotal}
            itemLabel="orders"
            hasMore={ordersPaginationHasMore}
            loading={ordersPageLoading}
            onPageChange={handleOrdersPageChange}
          />
          </>
        ) : (
          /* Inventory Table */
          <>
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
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                    Category
                  </th>
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Stock
                  </th>
                  <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody className="glass-row-divide">
                {displayedSkus.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-gutter-md py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                    >
                      {loading || invPageLoading ? 'Loading inventory...' : 'No SKUs found.'}
                    </td>
                  </tr>
                ) : (
                  displayedSkus.map((item) => {
                    const isLow = item.stock < LOW_STOCK_THRESHOLD;
                    return (
                      <tr
                        key={item.sku}
                        className="glass-row-hover transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-3.5 font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                          {item.sku}
                        </td>
                        <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface whitespace-nowrap">
                          <div className="flex items-center gap-gutter-sm">
                            <ProductThumb
                              key={item.product.image}
                              src={item.product.image}
                              alt={item.product.name}
                            />
                            <span>{item.name}</span>
                          </div>
                        </td>
                        <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="px-gutter-md py-3.5 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                              isLow
                                ? 'bg-warning-container text-on-warning-container'
                                : 'bg-success-container text-on-success-container'
                            }`}
                          >
                            {isLow ? 'Low Stock' : 'In Stock'}
                          </span>
                        </td>
                        <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                          {item.stock} units
                        </td>
                        <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                          {formatINR(item.price)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={invPage}
            pageSize={PAGE_SIZE}
            itemCount={displayedSkus.length}
            totalCount={invPaginationTotal}
            itemLabel="SKUs"
            hasMore={invPaginationHasMore}
            loading={invPageLoading}
            onPageChange={handleInvPageChange}
          />
          </>
        )}
      </section>
    </main>
  );
}
