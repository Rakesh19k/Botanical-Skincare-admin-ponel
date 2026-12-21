import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Order, OrderTracking, Payment } from '../../types';

interface OrdersState {
  orders: Order[];
  orderTracking: Record<string, OrderTracking>;
  payments: Record<string, Payment>;
  selectedOrderId: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: OrdersState = {
  orders: [],
  orderTracking: {},
  payments: {},
  selectedOrderId: null,
  loading: true,
  error: null,
};

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    setOrders(state, action: PayloadAction<Order[]>) {
      state.orders = action.payload;
      state.loading = false;
      if (!state.selectedOrderId && action.payload.length > 0) {
        state.selectedOrderId = action.payload[0].id;
      }
    },
    setOrderTrackingList(state, action: PayloadAction<OrderTracking[]>) {
      const map: Record<string, OrderTracking> = {};
      for (const item of action.payload) {
        map[item.orderId] = item;
      }
      state.orderTracking = map;
    },
    setPaymentsList(state, action: PayloadAction<Payment[]>) {
      const map: Record<string, Payment> = {};
      for (const payment of action.payload) {
        map[payment.orderId] = payment;
      }
      state.payments = map;
    },
    setSelectedOrderId(state, action: PayloadAction<string | null>) {
      state.selectedOrderId = action.payload;
    },
    setOrdersError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const {
  setOrders,
  setOrderTrackingList,
  setPaymentsList,
  setSelectedOrderId,
  setOrdersError,
} = ordersSlice.actions;
export default ordersSlice.reducer;
