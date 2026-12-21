export type RouteView = 'login' | 'dashboard' | 'orders' | 'order-detail' | 'customers' | 'profile';
export type ThemeMode = 'light' | 'dark';

export type OrderStatus =
  | 'Order placed'
  | 'Packed & sealed'
  | 'Out for delivery'
  | 'Delivered';

export type PaymentMethod = 'upi' | 'card' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type NotificationCategory = 'orders' | 'offers' | 'ritual' | 'account';
export type DashboardTab = 'orders' | 'inventory';

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'Order placed',
  'Packed & sealed',
  'Out for delivery',
  'Delivered',
];

export const LOW_STOCK_THRESHOLD = 15;

export function calculateShipping(subtotal: number): number {
  return subtotal >= 999 ? 0 : 99;
}

export interface Category {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
}

export interface ProductSize {
  sku: string;
  label: string;
  price: number;
  stock: number;
}

export interface ProductActive {
  name: string;
  benefit: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  tag: string;
  tagFeatured: boolean;
  shortDescription: string;
  mobileSummary: string;
  description: string;
  defaultSize: string;
  defaultPrice: number;
  currency: 'INR';
  sizes: ProductSize[];
  rating: number;
  reviewCount: number;
  phLabel: string;
  claimLabel: string;
  image: string;
  galleryImages: string[];
  actives: ProductActive[];
  howToUse: string;
  stock: number;
  inStock: boolean;
  updatedAt: string;
}

export interface PromoCode {
  code: string;
  label: string;
  discountPercent: number;
  minOrderAmount: number;
  active: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: 'customer' | 'admin';
  memberSince: string;
  isActive: boolean;
  savedPaymentMethods?: {
    defaultUpiId?: string;
    savedCardLast4?: string;
    savedCardBrand?: string;
  };
  skinProfile?: {
    skinType?: string;
    primaryConcerns?: string[];
    sensitivityLevel?: string;
    routineGoal?: string;
  };
  notificationPrefs?: {
    orderUpdates?: boolean;
    deliverySms?: boolean;
    ritualReminders?: boolean;
    botanicalOffers?: boolean;
    restockAlerts?: boolean;
  };
  wishlistProductIds?: string[];
  themePreference?: 'light' | 'dark';
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  cityStatePin?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  unitPrice: number;
  quantity: number;
}

export interface Cart {
  userId: string;
  updatedAt: string;
  items: CartItem[];
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  userId: string;
  addressId?: string;
  paymentId?: string;
  placedAt: string;
  placedDate: string;
  shortDate: string;
  status: OrderStatus;
  etaText: string;
  customerName: string;
  customerPhone?: string;
  addressShort?: string;
  fullAddress?: string;
  currency: 'INR';
  subtotal: number;
  discount: number;
  promoCode?: string | null;
  shipping: number;
  total: number;
  items: OrderItem[];
  internalNote?: string;
}

export interface TrackingStep {
  status: OrderStatus;
  timestamp: string;
  at?: string;
  completed: boolean;
  current: boolean;
}

export interface OrderTracking {
  orderId: string;
  userId?: string;
  statusSequence: OrderStatus[];
  currentStatus: OrderStatus;
  etaText: string;
  carrier: string;
  trackingNumber: string;
  updatedAt: string;
  steps: TrackingStep[];
}

export interface Payment {
  id: string;
  orderId: string;
  userId: string;
  method: PaymentMethod;
  label: string;
  upiId?: string | null;
  cardLast4?: string | null;
  status: PaymentStatus;
  currency: 'INR';
  subtotal: number;
  discount: number;
  promoCode?: string | null;
  shipping: number;
  amount: number;
  gatewayRef?: string;
  paidAt?: string;
  refundStatus?: string;
  refundAmount?: number;
}

export interface AppNotification {
  id: string;
  userId: string;
  orderId?: string | null;
  title: string;
  message: string;
  timestamp: string;
  category: NotificationCategory;
  read: boolean;
  href?: string;
}

export interface AdminUserState {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
}
