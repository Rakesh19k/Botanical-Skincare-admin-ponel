import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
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
} from '../types';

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
    if (currentVersion >= 4) {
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

    // Seed any missing products (non-destructive: keeps existing stock/edits intact)
    for (const prod of SEED_PRODUCTS) {
      const existing = await getDoc(doc(db, 'products', prod.id));
      if (!existing.exists()) {
        batch.set(doc(db, 'products', prod.id), prod);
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
      version: 4,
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
