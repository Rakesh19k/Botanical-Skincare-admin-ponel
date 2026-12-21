import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { Download, Search } from 'lucide-react';
import { Address, Order, UserProfile } from '../types';
import { fetchUsersPage, PAGE_SIZE } from '../services/firestoreService';
import { CustomerAvatar } from '../components/CustomerAvatar';
import { Pagination } from '../components/Pagination';
import { downloadCSV, formatINR, getInitials } from '../utils/format';

interface CustomersScreenProps {
  users: UserProfile[];
  addresses: Address[];
  orders: Order[];
  loading: boolean;
  refreshTick?: number;
  onInspectOrder: (orderId: string) => void;
  onExportToast: (message: string) => void;
}

type TierFilter = 'all' | 'VIP' | 'Active';

export function CustomersScreen({
  users,
  addresses,
  orders,
  loading,
  refreshTick = 0,
  onInspectOrder,
  onExportToast,
}: CustomersScreenProps) {
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageUsers, setPageUsers] = useState<UserProfile[]>([]);
  const [pageLoading, setPageLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalServerCount, setTotalServerCount] = useState(0);
  const cursorsRef = useRef<(QueryDocumentSnapshot | null)[]>([null]);

  const isClientFiltering = tierFilter !== 'all' || searchQuery.trim().length > 0;

  const loadServerPage = useCallback(async (targetPage: number, resetCursors = false) => {
    if (resetCursors) {
      cursorsRef.current = [null];
    }
    const cursor = cursorsRef.current[targetPage - 1] ?? null;
    setPageLoading(true);
    try {
      const res = await fetchUsersPage({
        pageSize: PAGE_SIZE,
        cursor,
      });
      setPageUsers(res.items);
      setHasMore(res.hasMore);
      setTotalServerCount(res.totalCount);
      if (res.lastDoc) {
        cursorsRef.current[targetPage] = res.lastDoc;
      }
    } catch (err) {
      console.error('Failed to load customers page:', err);
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
    void loadServerPage(1, true);
  }, [refreshTick, loadServerPage]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (!isClientFiltering) {
      void loadServerPage(nextPage, false);
    }
  };

  const enrichedCustomers = useMemo(() => {
    return users.map((user) => {
      const userOrders = orders
        .filter((o) => o.userId === user.id)
        .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());
      const lifetimeSpend = userOrders.reduce((sum, o) => sum + o.total, 0);
      const defaultAddr =
        addresses.find((a) => a.userId === user.id && a.isDefault) ??
        addresses.find((a) => a.userId === user.id);
      const tier: 'VIP' | 'Active' =
        lifetimeSpend >= 4000 || userOrders.length >= 3 ? 'VIP' : 'Active';

      return {
        user,
        city: defaultAddr?.city ?? '—',
        ordersCount: userOrders.length,
        lifetimeSpend,
        tier,
        latestOrderId: userOrders[0]?.id ?? null,
      };
    });
  }, [users, addresses, orders]);

  const repeatBuyersCount = useMemo(
    () => enrichedCustomers.filter((c) => c.ordersCount > 1).length,
    [enrichedCustomers]
  );

  const repeatRate =
    enrichedCustomers.length > 0
      ? ((repeatBuyersCount / enrichedCustomers.length) * 100).toFixed(1)
      : '0.0';

  const avgOrderValue = useMemo(() => {
    if (orders.length === 0) return 0;
    const total = orders.reduce((sum, o) => sum + o.total, 0);
    return Math.round(total / orders.length);
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedCustomers.filter((entry) => {
      const matchesTier = tierFilter === 'all' || entry.tier === tierFilter;
      if (!matchesTier) return false;
      if (!q) return true;
      return (
        entry.user.name.toLowerCase().includes(q) ||
        entry.user.email.toLowerCase().includes(q) ||
        entry.city.toLowerCase().includes(q)
      );
    });
  }, [enrichedCustomers, tierFilter, searchQuery]);

  const displayedCustomers = useMemo(() => {
    if (isClientFiltering) {
      const start = (page - 1) * PAGE_SIZE;
      return filteredCustomers.slice(start, start + PAGE_SIZE);
    }
    const enrichedMap = new Map(enrichedCustomers.map((e) => [e.user.id, e]));
    return pageUsers.map((user) => {
      const existing = enrichedMap.get(user.id);
      if (existing) return existing;
      const defaultAddr =
        addresses.find((a) => a.userId === user.id && a.isDefault) ??
        addresses.find((a) => a.userId === user.id);
      return {
        user,
        city: defaultAddr?.city ?? '—',
        ordersCount: 0,
        lifetimeSpend: 0,
        tier: 'Active' as const,
        latestOrderId: null,
      };
    });
  }, [isClientFiltering, filteredCustomers, page, enrichedCustomers, pageUsers, addresses]);

  const paginationTotal = isClientFiltering
    ? filteredCustomers.length
    : totalServerCount || users.length;
  const paginationHasMore = isClientFiltering
    ? page * PAGE_SIZE < filteredCustomers.length
    : hasMore;

  const handleExport = () => {
    downloadCSV(
      'verdea-customers.csv',
      ['Name', 'Email', 'Phone', 'City', 'Orders', 'Lifetime Spend (INR)', 'Tier', 'Member Since'],
      filteredCustomers.map((c) => [
        c.user.name,
        c.user.email,
        c.user.phone ?? '',
        c.city,
        c.ordersCount,
        c.lifetimeSpend,
        c.tier,
        c.user.memberSince,
      ])
    );
    onExportToast(`Exported ${filteredCustomers.length} customers to CSV`);
  };

  return (
    <main className="flex-1 min-w-0 p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Customer Directory
            </h1>
            <span className="px-2.5 py-0.5 rounded-full liquid-glass-subtle font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {users.length} {users.length === 1 ? 'shopper' : 'shoppers'}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Every shopper who signs in to the storefront appears here live from Firestore.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded-full liquid-glass-btn-secondary text-light-on-surface font-label text-label-lg whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export customers</span>
        </button>
      </header>

      {/* 3-Column Customer KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch">
        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            Total Shoppers
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : users.length}
          </p>
          <span className="font-body text-body-sm text-success tabular-nums">
            {users.filter((u) => u.isActive).length} active accounts
          </span>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            Repeat Buyers
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : `${repeatRate}%`}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {repeatBuyersCount} returning {repeatBuyersCount === 1 ? 'customer' : 'customers'}
          </span>
        </article>

        <article className="h-full rounded-xl liquid-glass-card p-gutter-lg flex flex-col justify-between gap-gutter-sm">
          <h2 className="font-label text-label-md text-light-on-surface-variant">
            Avg. Order Value
          </h2>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : formatINR(avgOrderValue)}
          </p>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            Across {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </span>
        </article>
      </section>

      {/* Filter Bar + Customer Table */}
      <section className="rounded-xl liquid-glass-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter by customer tier">
            {(['all', 'VIP', 'Active'] as TierFilter[]).map((tier) => {
              const active = tierFilter === tier;
              const label = tier === 'all' ? 'All' : tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    setTierFilter(tier);
                    setPage(1);
                  }}
                  aria-pressed={active}
                  className={`px-gutter-md py-2 rounded-full font-label text-label-md transition-all duration-state-change whitespace-nowrap shrink-0 ${
                    active
                      ? 'liquid-glass-pill-active'
                      : 'liquid-glass-btn-secondary text-light-on-surface'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="w-full sm:w-72">
            <label className="relative flex items-center">
              <span className="sr-only">Search customers</span>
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
                placeholder="Search name, email, city..."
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
                  Customer
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  City
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Orders
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Lifetime Spend
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">
                  Tier
                </th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="glass-row-divide">
              {displayedCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-gutter-md py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    {loading || pageLoading ? 'Loading customers...' : 'No customers match the selected filters.'}
                  </td>
                </tr>
              ) : (
                displayedCustomers.map(({ user, city, ordersCount, lifetimeSpend, tier, latestOrderId }) => (
                  <tr
                    key={user.id}
                    className="glass-row-hover transition-colors duration-state-change"
                  >
                    <td className="px-gutter-md py-3.5">
                      <div className="flex items-center gap-gutter-sm">
                        <CustomerAvatar
                          name={user.name}
                          initials={getInitials(user.name)}
                          avatarUrl={user.avatar?.startsWith('http') ? user.avatar : undefined}
                          sizeClass="w-9 h-9"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-sm text-light-on-surface truncate">
                            {user.name}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                            {user.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
                      {city}
                    </td>
                    <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                      {ordersCount}
                    </td>
                    <td className="px-gutter-md py-3.5 font-body text-body-md text-light-on-surface text-right tabular-nums whitespace-nowrap">
                      {formatINR(lifetimeSpend)}
                    </td>
                    <td className="px-gutter-md py-3.5 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                          tier === 'VIP'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-light-secondary-container text-light-on-secondary-container'
                        }`}
                      >
                        {tier}
                      </span>
                    </td>
                    <td className="px-gutter-md py-3.5 text-right whitespace-nowrap">
                      {latestOrderId ? (
                        <button
                          type="button"
                          onClick={() => onInspectOrder(latestOrderId)}
                          className="font-label text-label-md text-light-primary hover:underline"
                        >
                          Inspect order
                        </button>
                      ) : (
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          No orders
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          itemCount={displayedCustomers.length}
          totalCount={paginationTotal}
          itemLabel="customers"
          hasMore={paginationHasMore}
          loading={pageLoading}
          onPageChange={handlePageChange}
        />
      </section>
    </main>
  );
}
