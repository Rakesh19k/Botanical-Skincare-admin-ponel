import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import {
  ALLOWED_ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './firebase';
import {
  Address,
  AppNotification,
  Category,
  DashboardTab,
  LOW_STOCK_THRESHOLD,
  Order,
  OrderStatus,
  OrderTracking,
  Payment,
  PaymentStatus,
  Product,
  PromoCode,
  RouteView,
  UserProfile,
} from './types';
import {
  ensureDatabaseSeeded,
  restockProductSku,
  saveProductInDb,
  updateOrderNoteInDb,
  updateOrderStatusInDb,
  updatePaymentStatusInDb,
} from './services/firestoreService';
import { useAppDispatch, useAppSelector } from './store/hooks';
import {
  clearAuth,
  setAuthError,
  setAuthResolved,
  setSelectedHub,
} from './store/slices/authSlice';
import {
  setCatalogError,
  setCategories,
  setProducts,
  setPromoCodes,
  setSeeded,
} from './store/slices/catalogSlice';
import {
  setOrders,
  setOrdersError,
  setOrderTrackingList,
  setPaymentsList,
  setSelectedOrderId,
} from './store/slices/ordersSlice';
import {
  setAddresses,
  setCustomersError,
  setNotifications,
  setUsers,
} from './store/slices/customersSlice';
import {
  dismissToast,
  setActiveTab,
  setActiveView,
  setAddProductModalOpen,
  setRestockModalOpen,
  setTheme,
  showToast,
  toggleTheme,
} from './store/slices/uiSlice';
import { getNextOrderStatus } from './utils/format';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { RestockModal } from './components/RestockModal';
import { AddProductModal } from './components/AddProductModal';
import { VerdeaLogo } from './components/VerdeaLogo';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { OrdersScreen } from './screens/OrdersScreen';
import { CustomersScreen } from './screens/CustomersScreen';
import { OrderInspectionScreen } from './screens/OrderInspectionScreen';
import { ProfileScreen } from './screens/ProfileScreen';

export default function App() {
  const dispatch = useAppDispatch();

  const { authReady, user, isAuthorizedAdmin, accessDenied, selectedHub, authError } =
    useAppSelector((state) => state.auth);
  const { categories, products, loading: catalogLoading } = useAppSelector(
    (state) => state.catalog
  );
  const {
    orders,
    orderTracking,
    payments,
    selectedOrderId,
    loading: ordersLoading,
  } = useAppSelector((state) => state.orders);
  const { users, addresses, loading: customersLoading } = useAppSelector(
    (state) => state.customers
  );
  const { activeView, activeTab, theme, toastMessage, restockModalOpen, addProductModalOpen } =
    useAppSelector((state) => state.ui);
  const [dataRefreshTick, setDataRefreshTick] = useState(0);

  const notify = useCallback(
    (message: string) => {
      dispatch(showToast(message));
    },
    [dispatch]
  );

  // Sync theme mode with document root and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('verdea-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => dispatch(dismissToast()), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage, dispatch]);

  // Startup Firestore connectivity check
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        dispatch(
          setAuthResolved({
            user: null,
            isAuthorizedAdmin: false,
            accessDenied: false,
          })
        );
        return;
      }

      const email = (fbUser.email ?? '').toLowerCase();
      const authorized = fbUser.emailVerified && email === ALLOWED_ADMIN_EMAIL;

      dispatch(
        setAuthResolved({
          user: {
            uid: fbUser.uid,
            email: fbUser.email ?? '',
            displayName: fbUser.displayName ?? 'VERDÉA Admin',
            photoURL: fbUser.photoURL,
            emailVerified: fbUser.emailVerified,
          },
          isAuthorizedAdmin: authorized,
          accessDenied: !authorized,
        })
      );
    });
    return unsubscribe;
  }, [dispatch]);

  // Public catalog listeners (categories, products, promoCodes) — safe for storefront preview too
  useEffect(() => {
    const unsubCategories = onSnapshot(
      query(collection(db, 'categories'), limit(50)),
      (snap) => {
        dispatch(setCategories(snap.docs.map((d) => d.data() as Category)));
      },
      (err) => {
        dispatch(setCatalogError(err.message));
      }
    );

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), limit(100)),
      (snap) => {
        dispatch(setProducts(snap.docs.map((d) => d.data() as Product)));
      },
      (err) => {
        dispatch(setCatalogError(err.message));
      }
    );

    const unsubPromos = onSnapshot(
      query(collection(db, 'promoCodes'), limit(50)),
      (snap) => {
        dispatch(setPromoCodes(snap.docs.map((d) => d.data() as PromoCode)));
      },
      (err) => {
        dispatch(setCatalogError(err.message));
      }
    );

    return () => {
      unsubCategories();
      unsubProducts();
      unsubPromos();
    };
  }, [dispatch]);

  // Once authorized admin signs in: run one-time database seed & subscribe to protected collections
  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin || !user?.email) return;

    let cancelled = false;
    ensureDatabaseSeeded(user.email)
      .then((didSeed) => {
        if (cancelled) return;
        dispatch(setSeeded(true));
        if (didSeed) {
          notify('Initialized VERDÉA Firestore database with catalog & sample orders');
          setDataRefreshTick((t) => t + 1);
        }
      })
      .catch((err) => {
        console.error('Seed check error:', err);
      });

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        dispatch(setUsers(snap.docs.map((d) => d.data() as UserProfile)));
      },
      (err) => {
        dispatch(setCustomersError(err.message));
        handleFirestoreError(err, OperationType.LIST, 'users');
      }
    );

    const unsubAddresses = onSnapshot(
      query(collection(db, 'addresses'), limit(200)),
      (snap) => {
        dispatch(setAddresses(snap.docs.map((d) => d.data() as Address)));
      },
      (err) => {
        dispatch(setCustomersError(err.message));
        handleFirestoreError(err, OperationType.LIST, 'addresses');
      }
    );

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), limit(200)),
      (snap) => {
        dispatch(setOrders(snap.docs.map((d) => d.data() as Order)));
      },
      (err) => {
        dispatch(setOrdersError(err.message));
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );

    const unsubTracking = onSnapshot(
      query(collection(db, 'orderTracking'), limit(200)),
      (snap) => {
        dispatch(setOrderTrackingList(snap.docs.map((d) => d.data() as OrderTracking)));
      },
      (err) => {
        dispatch(setOrdersError(err.message));
        handleFirestoreError(err, OperationType.LIST, 'orderTracking');
      }
    );

    const unsubPayments = onSnapshot(
      query(collection(db, 'payments'), limit(200)),
      (snap) => {
        dispatch(setPaymentsList(snap.docs.map((d) => d.data() as Payment)));
      },
      (err) => {
        dispatch(setOrdersError(err.message));
        handleFirestoreError(err, OperationType.LIST, 'payments');
      }
    );

    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), limit(200)),
      (snap) => {
        dispatch(setNotifications(snap.docs.map((d) => d.data() as AppNotification)));
      },
      (err) => {
        dispatch(setCustomersError(err.message));
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      }
    );

    return () => {
      cancelled = true;
      unsubUsers();
      unsubAddresses();
      unsubOrders();
      unsubTracking();
      unsubPayments();
      unsubNotifications();
    };
  }, [authReady, isAuthorizedAdmin, user?.email, dispatch, notify]);

  const navigate = useCallback(
    (view: RouteView, options?: { tab?: DashboardTab; orderId?: string }) => {
      const nextTab = options?.tab ?? activeTab;
      const nextOrderId = options?.orderId ?? selectedOrderId;

      dispatch(setActiveView(view));
      if (options?.tab) dispatch(setActiveTab(options.tab));
      if (options?.orderId) dispatch(setSelectedOrderId(options.orderId));

      let hash = 'dashboard';
      if (view === 'login') hash = 'login';
      else if (view === 'orders') hash = 'orders';
      else if (view === 'customers') hash = 'customers';
      else if (view === 'profile') hash = 'profile';
      else if (view === 'order-detail' && nextOrderId) hash = `orders/${nextOrderId}`;
      else if (view === 'dashboard' && nextTab === 'inventory') hash = 'inventory';

      window.history.replaceState(null, '', `#${hash}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [dispatch, activeTab, selectedOrderId]
  );

  const handleGoogleSignIn = async () => {
    dispatch(setAuthError(null));
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const signedInEmail = (result.user.email ?? '').toLowerCase();
      if (signedInEmail === ALLOWED_ADMIN_EMAIL && result.user.emailVerified) {
        navigate('dashboard', { tab: 'orders' });
        notify(`Signed in as ${result.user.email}`);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      if (!message.includes('popup-closed-by-user')) {
        dispatch(setAuthError(message));
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    dispatch(clearAuth());
    navigate('login');
  };

  const handleRestockVariant = async (product: Product, sku: string, quantity: number) => {
    await restockProductSku(product, sku, quantity);
    setDataRefreshTick((t) => t + 1);
    notify(`Restocked ${product.name} (${sku}) +${quantity} units`);
  };

  const handleAddProduct = async (product: Product) => {
    await saveProductInDb(product);
    setDataRefreshTick((t) => t + 1);
    notify(`Published ${product.name} to Firestore catalog`);
  };

  const handleUpdateOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    await updateOrderStatusInDb(order, nextStatus, orderTracking[order.id]);
    setDataRefreshTick((t) => t + 1);
    notify(`Order #${order.id} updated to "${nextStatus}"`);
  };

  const handleOrderAction = async (order: Order) => {
    const nextStatus = getNextOrderStatus(order.status);
    if (order.status === 'Order placed' || order.status === 'Packed & sealed') {
      if (nextStatus) {
        await handleUpdateOrderStatus(order, nextStatus);
      }
    } else {
      navigate('order-detail', { orderId: order.id });
    }
  };

  const handleUpdatePaymentStatus = async (paymentId: string, status: PaymentStatus) => {
    await updatePaymentStatusInDb(paymentId, status);
    notify(`Payment status updated to "${status}"`);
  };

  const handleSaveNote = async (orderId: string, note: string) => {
    await updateOrderNoteInDb(orderId, note);
    notify(`Saved internal note for #${orderId}`);
  };

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered').length,
    [orders]
  );

  const lowStockCount = useMemo(
    () =>
      products.reduce(
        (count, p) => count + p.sizes.filter((s) => s.stock < LOW_STOCK_THRESHOLD).length,
        0
      ),
    [products]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? orders[0],
    [orders, selectedOrderId]
  );

  const selectedCustomer = useMemo(
    () => users.find((u) => u.id === selectedOrder?.userId),
    [users, selectedOrder]
  );

  const customerOrders = useMemo(
    () => orders.filter((o) => o.userId === selectedOrder?.userId),
    [orders, selectedOrder]
  );

  const customerLifetimeSpend = useMemo(
    () => customerOrders.reduce((sum, o) => sum + o.total, 0),
    [customerOrders]
  );

  const AmbientOrbs = () => (
    <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div className="ambient-orb ambient-orb-1" />
      <div className="ambient-orb ambient-orb-2" />
      <div className="ambient-orb ambient-orb-3" />
    </div>
  );

  // Loading gate while Firebase Auth initializes
  if (!authReady) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-gutter-lg">
        <AmbientOrbs />
        <div className="relative z-10 liquid-glass-surface rounded-xl px-gutter-xl py-gutter-lg flex flex-col items-center gap-gutter-md">
          <VerdeaLogo size={42} />
          <span className="font-display text-headline-sm tracking-[0.22em] text-light-on-surface">
            VERDÉA
          </span>
        </div>
      </div>
    );
  }

  // Auth gate: only verified r.rakesh2003k@gmail.com may access Admin Console
  if (!isAuthorizedAdmin || !user) {
    return (
      <>
        <LoginScreen
          selectedHub={selectedHub}
          theme={theme}
          accessDenied={accessDenied}
          currentUser={user}
          authError={authError}
          onHubChange={(hub) => dispatch(setSelectedHub(hub))}
          onToggleTheme={() => dispatch(toggleTheme())}
          onGoogleSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
        />
        <Toast message={toastMessage} onDismiss={() => dispatch(dismissToast())} />
      </>
    );
  }

  const isLoading = catalogLoading || ordersLoading || customersLoading;

  return (
    <div className="relative min-h-screen flex flex-col lg:flex-row">
      <AmbientOrbs />

      <div className="relative z-10 flex flex-col lg:flex-row flex-1 min-w-0">
        <Sidebar
          activeView={activeView}
          activeTab={activeTab}
          theme={theme}
          pendingOrdersCount={pendingOrdersCount}
          lowStockCount={lowStockCount}
          adminUser={user}
          onNavigate={navigate}
          onToggleTheme={() => dispatch(toggleTheme())}
          onSignOut={handleSignOut}
        />

        {activeView === 'dashboard' && (
          <DashboardScreen
            orders={orders}
            products={products}
            users={users}
            loading={isLoading}
            refreshTick={dataRefreshTick}
            activeTab={activeTab}
            onTabChange={(tab) => navigate('dashboard', { tab })}
            onRestockVariant={handleRestockVariant}
            onOpenRestockModal={() => dispatch(setRestockModalOpen(true))}
            onOpenAddProductModal={() => dispatch(setAddProductModalOpen(true))}
            onOrderAction={handleOrderAction}
            onInspectOrder={(orderId) => navigate('order-detail', { orderId })}
            onViewAllOrders={() => navigate('orders')}
            onExportToast={notify}
          />
        )}

        {activeView === 'orders' && (
          <OrdersScreen
            orders={orders}
            payments={payments}
            loading={isLoading}
            refreshTick={dataRefreshTick}
            onOrderAction={handleOrderAction}
            onInspectOrder={(orderId) => navigate('order-detail', { orderId })}
            onExportToast={notify}
          />
        )}

        {activeView === 'customers' && (
          <CustomersScreen
            users={users}
            addresses={addresses}
            orders={orders}
            loading={isLoading}
            refreshTick={dataRefreshTick}
            onInspectOrder={(orderId) => navigate('order-detail', { orderId })}
            onExportToast={notify}
          />
        )}

        {activeView === 'profile' && (
          <ProfileScreen
            adminUser={user}
            selectedHub={selectedHub}
            theme={theme}
            ordersCount={orders.length}
            pendingOrdersCount={pendingOrdersCount}
            customersCount={users.length}
            productsCount={products.length}
            onHubChange={(hub) => {
              dispatch(setSelectedHub(hub));
              notify(`Default hub updated to ${hub}`);
            }}
            onThemeChange={(mode) => {
              dispatch(setTheme(mode));
              notify(`Switched to ${mode === 'dark' ? 'Dark' : 'Light'} Liquid Glass theme`);
            }}
            onSignOut={handleSignOut}
          />
        )}

        {activeView === 'order-detail' && selectedOrder && (
          <OrderInspectionScreen
            order={selectedOrder}
            customer={selectedCustomer}
            customerOrdersCount={customerOrders.length}
            customerLifetimeSpend={customerLifetimeSpend}
            tracking={orderTracking[selectedOrder.id]}
            payment={payments[selectedOrder.id]}
            products={products}
            hub={selectedHub}
            onBack={() => navigate('orders')}
            onViewCustomerDirectory={() => navigate('customers')}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdatePaymentStatus={handleUpdatePaymentStatus}
            onSaveNote={handleSaveNote}
          />
        )}

        {activeView === 'order-detail' && !selectedOrder && (
          <main className="flex-1 p-gutter-xl flex items-center justify-center">
            <div className="liquid-glass-surface rounded-xl p-gutter-xl text-center flex flex-col gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                {ordersLoading ? 'Loading orders...' : 'No orders yet'}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Orders placed from the storefront will appear here in real time.
              </p>
            </div>
          </main>
        )}
      </div>

      <RestockModal
        isOpen={restockModalOpen}
        products={products}
        onClose={() => dispatch(setRestockModalOpen(false))}
        onRestock={handleRestockVariant}
      />

      <AddProductModal
        isOpen={addProductModalOpen}
        categories={categories}
        onClose={() => dispatch(setAddProductModalOpen(false))}
        onSave={handleAddProduct}
      />

      <Toast message={toastMessage} onDismiss={() => dispatch(dismissToast())} />
    </div>
  );
}
