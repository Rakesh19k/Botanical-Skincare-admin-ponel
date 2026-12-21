import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  QueryConstraint,
  QueryDocumentSnapshot,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SEED_ADDRESSES,
  SEED_CARTS,
  SEED_CATEGORIES,
  SEED_NOTIFICATIONS,
  SEED_ORDER_TRACKING,
  SEED_ORDERS,
  SEED_PAYMENTS,
  SEED_PRODUCTS,
  SEED_PROMO_CODES,
  SEED_USERS,
} from '../data/seed';
import {
  AppNotification,
  ORDER_STATUS_SEQUENCE,
  Order,
  OrderStatus,
  OrderTracking,
  PaymentStatus,
  Product,
  TrackingStep,
  UserProfile,
} from '../types';

export const PAGE_SIZE = 15;

export interface PaginatedResult<T> {
  items: T[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
  totalCount: number;
}

export async function fetchOrdersPage(options?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot | null;
  status?: OrderStatus | 'all';
}): Promise<PaginatedResult<Order>> {
  const pageSize = options?.pageSize ?? PAGE_SIZE;
  const cursor = options?.cursor ?? null;
  const status = options?.status ?? 'all';
  const ordersCol = collection(db, 'orders');

  try {
    const countConstraints: QueryConstraint[] =
      status !== 'all' ? [where('status', '==', status)] : [];
    const countSnap = await getCountFromServer(query(ordersCol, ...countConstraints));
    const totalCount = countSnap.data().count;

    const buildQuery = (withOrderBy: boolean) => {
      const constraints: QueryConstraint[] = [];
      if (status !== 'all') constraints.push(where('status', '==', status));
      if (withOrderBy) constraints.push(orderBy('placedAt', 'desc'));
      if (cursor) constraints.push(startAfter(cursor));
      constraints.push(limit(pageSize + 1));
      return query(ordersCol, ...constraints);
    };

    let snap;
    try {
      snap = await getDocs(buildQuery(true));
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      // Gracefully handle missing composite index when filtering by status + ordering by placedAt
      if (status !== 'all' && (msg.includes('index') || msg.includes('failed-precondition'))) {
        snap = await getDocs(buildQuery(false));
      } else {
        throw err;
      }
    }

    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => d.data() as Order);

    return {
      items,
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
      totalCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchProductsPage(options?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot | null;
}): Promise<PaginatedResult<Product>> {
  const pageSize = options?.pageSize ?? PAGE_SIZE;
  const cursor = options?.cursor ?? null;
  const productsCol = collection(db, 'products');

  try {
    const countSnap = await getCountFromServer(productsCol);
    const totalCount = countSnap.data().count;

    const constraints: QueryConstraint[] = [orderBy('name', 'asc')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(productsCol, ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => d.data() as Product);

    return {
      items,
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
      totalCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchUsersPage(options?: {
  pageSize?: number;
  cursor?: QueryDocumentSnapshot | null;
}): Promise<PaginatedResult<UserProfile>> {
  const pageSize = options?.pageSize ?? PAGE_SIZE;
  const cursor = options?.cursor ?? null;
  const usersCol = collection(db, 'users');

  try {
    const countSnap = await getCountFromServer(usersCol);
    const totalCount = countSnap.data().count;

    const constraints: QueryConstraint[] = [orderBy('memberSince', 'desc')];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(pageSize + 1));

    const snap = await getDocs(query(usersCol, ...constraints));
    const hasMore = snap.docs.length > pageSize;
    const pageDocs = hasMore ? snap.docs.slice(0, pageSize) : snap.docs;
    const items = pageDocs.map((d) => d.data() as UserProfile);

    return {
      items,
      lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
      hasMore,
      totalCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

function formatReadableTimestamp(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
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

export async function ensureDatabaseSeeded(adminEmail: string): Promise<boolean> {
  const sentinelRef = doc(db, 'config', 'seedMeta');
  try {
    const snap = await getDoc(sentinelRef);
    const currentVersion = snap.exists() ? Number(snap.data()?.version ?? 0) : 0;
    if (currentVersion >= 9) {
      return false;
    }

    const batch = writeBatch(db);

    if (currentVersion === 0) {
      for (const cat of SEED_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), cat, { merge: true });
      }
      for (const promo of SEED_PROMO_CODES) {
        batch.set(doc(db, 'promoCodes', promo.code), promo, { merge: true });
      }
      for (const cart of SEED_CARTS) {
        batch.set(doc(db, 'carts', cart.userId), cart, { merge: true });
      }
      for (const notif of SEED_NOTIFICATIONS) {
        batch.set(doc(db, 'notifications', notif.id), notif, { merge: true });
      }
    }

    // Seed any missing products or update embedded-image products to latest labeled packs
    for (const prod of SEED_PRODUCTS) {
      const productRef = doc(db, 'products', prod.id);
      const existing = await getDoc(productRef);
      if (!existing.exists()) {
        batch.set(productRef, prod);
      } else if (prod.image.startsWith('data:image/')) {
        const existingImage = String(existing.data()?.image ?? '');
        if (existingImage !== prod.image) {
          batch.update(productRef, {
            image: prod.image,
            galleryImages: prod.galleryImages,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }

    // Seed any missing users, addresses, orders, and payments
    for (const user of SEED_USERS) {
      const existing = await getDoc(doc(db, 'users', user.id));
      if (!existing.exists()) {
        batch.set(doc(db, 'users', user.id), user);
      }
    }
    for (const addr of SEED_ADDRESSES) {
      const existing = await getDoc(doc(db, 'addresses', addr.id));
      if (!existing.exists()) {
        batch.set(doc(db, 'addresses', addr.id), addr);
      }
    }
    for (const order of SEED_ORDERS) {
      const existing = await getDoc(doc(db, 'orders', order.id));
      if (!existing.exists()) {
        batch.set(doc(db, 'orders', order.id), order);
      }
    }
    for (const tracking of SEED_ORDER_TRACKING) {
      const trackingRef = doc(db, 'orderTracking', tracking.orderId);
      const existing = await getDoc(trackingRef);
      if (!existing.exists()) {
        batch.set(trackingRef, tracking);
      } else {
        // v4 migration: ensure seeded tracking steps include exact ISO `at` & full date+year+time
        const existingData = existing.data() as OrderTracking;
        const missingExactTimes = (existingData.steps ?? []).some(
          (step) => (step.completed || step.current) && !step.at
        );
        if (missingExactTimes) {
          const seedByStatus = new Map(tracking.steps.map((s) => [s.status, s]));
          const patchedSteps = (existingData.steps ?? []).map((step) => {
            if (!step.completed && !step.current) return step;
            if (step.at) return step;
            const seedStep = seedByStatus.get(step.status);
            if (seedStep?.at) {
              return { ...step, at: seedStep.at, timestamp: seedStep.timestamp };
            }
            return step;
          });
          batch.update(trackingRef, { steps: patchedSteps });
        }
      }
    }
    for (const payment of SEED_PAYMENTS) {
      const existing = await getDoc(doc(db, 'payments', payment.id));
      if (!existing.exists()) {
        batch.set(doc(db, 'payments', payment.id), payment);
      }
    }

    batch.set(sentinelRef, {
      seeded: true,
      seededAt: new Date().toISOString(),
      seededBy: adminEmail,
      version: 9,
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/seedMeta');
  }
}

export async function restockProductSku(
  product: Product,
  sku: string,
  quantity: number
): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const updatedSizes = product.sizes.map((s) =>
      s.sku === sku ? { ...s, stock: Math.max(0, s.stock + quantity) } : s
    );
    const defaultVariant = updatedSizes.find((s) => s.label === product.defaultSize) ?? updatedSizes[0];
    const totalStock = defaultVariant?.stock ?? updatedSizes.reduce((acc, s) => acc + s.stock, 0);

    await updateDoc(doc(db, 'products', product.id), {
      sizes: updatedSizes,
      stock: totalStock,
      inStock: updatedSizes.some((s) => s.stock > 0),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveProductInDb(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    await setDoc(doc(db, 'products', product.id), {
      ...product,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateOrderNoteInDb(orderId: string, internalNote: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      internalNote: internalNote.slice(0, 1000),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updatePaymentStatusInDb(
  paymentId: string,
  status: PaymentStatus
): Promise<void> {
  const path = `payments/${paymentId}`;
  try {
    await updateDoc(doc(db, 'payments', paymentId), {
      status,
      ...(status === 'paid' ? { paidAt: new Date().toISOString() } : {}),
      ...(status === 'refunded' ? { refundStatus: 'refunded' } : {}),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatusInDb(
  order: Order,
  nextStatus: OrderStatus,
  existingTracking?: OrderTracking
): Promise<void> {
  const orderPath = `orders/${order.id}`;
  try {
    const batch = writeBatch(db);
    const nowIso = new Date().toISOString();
    const readableTs = formatReadableTimestamp(nowIso);

    const etaText =
      nextStatus === 'Delivered'
        ? `Delivered on ${new Date(nowIso).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}, ${new Date(nowIso).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          })}`
        : nextStatus === 'Out for delivery'
          ? 'Arriving today by 6:00 PM'
          : nextStatus === 'Packed & sealed'
            ? 'Ready for courier pickup'
            : 'Processing at fulfillment hub';

    batch.update(doc(db, 'orders', order.id), {
      status: nextStatus,
      etaText,
    });

    const nextIdx = ORDER_STATUS_SEQUENCE.indexOf(nextStatus);
    const prevStepsMap = new Map(
      (existingTracking?.steps ?? []).map((s) => [s.status, s])
    );

    const updatedSteps: TrackingStep[] = ORDER_STATUS_SEQUENCE.map((stepStatus, idx) => {
      const prevStep = prevStepsMap.get(stepStatus);
      const completed = nextStatus === 'Delivered' ? true : idx < nextIdx;
      const current = nextStatus === 'Delivered' ? false : idx === nextIdx;

      if (idx === nextIdx) {
        return {
          status: stepStatus,
          timestamp: readableTs,
          at: nowIso,
          completed,
          current,
        };
      }

      if (idx < nextIdx) {
        // Keep exact historical timestamp; backfill Order placed from order.placedAt if absent
        if (prevStep?.at) {
          return {
            status: stepStatus,
            timestamp: prevStep.timestamp,
            at: prevStep.at,
            completed: true,
            current: false,
          };
        }
        if (prevStep?.timestamp && prevStep.timestamp !== 'Pending' && !prevStep.timestamp.startsWith('Est.')) {
          return {
            status: stepStatus,
            timestamp: prevStep.timestamp,
            ...(stepStatus === 'Order placed' && order.placedAt ? { at: order.placedAt } : {}),
            completed: true,
            current: false,
          };
        }
        const fallbackIso = stepStatus === 'Order placed' && order.placedAt ? order.placedAt : nowIso;
        return {
          status: stepStatus,
          timestamp: formatReadableTimestamp(fallbackIso),
          at: fallbackIso,
          completed: true,
          current: false,
        };
      }

      // Future steps
      return {
        status: stepStatus,
        timestamp:
          prevStep?.timestamp && prevStep.timestamp.startsWith('Est.')
            ? prevStep.timestamp
            : 'Pending',
        completed: false,
        current: false,
      };
    });

    if (existingTracking) {
      batch.update(doc(db, 'orderTracking', order.id), {
        currentStatus: nextStatus,
        etaText,
        updatedAt: nowIso,
        steps: updatedSteps,
      });
    } else {
      const newTracking: OrderTracking = {
        orderId: order.id,
        userId: order.userId,
        statusSequence: ORDER_STATUS_SEQUENCE,
        currentStatus: nextStatus,
        etaText,
        carrier: 'BlueDart Express',
        trackingNumber: `BD-BLR-${order.id.replace(/[^0-9]/g, '') || '0000'}`,
        updatedAt: nowIso,
        steps: updatedSteps,
      };
      batch.set(doc(db, 'orderTracking', order.id), newTracking);
    }

    // Push a live order notification to the customer's notification feed
    const notifId = `notif-${order.id}-${Date.now()}`;
    const notification: AppNotification = {
      id: notifId,
      userId: order.userId,
      orderId: order.id,
      title: `Order #${order.id}: ${nextStatus}`,
      message:
        nextStatus === 'Delivered'
          ? `Your order #${order.id} has been delivered. Enjoy your VERDÉA ritual.`
          : `Your order #${order.id} status updated to "${nextStatus}". ${etaText}.`,
      timestamp: readableTs,
      category: 'orders',
      read: false,
      href: `/orders?order=${order.id}`,
    };
    batch.set(doc(db, 'notifications', notifId), notification);

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, orderPath);
  }
}
