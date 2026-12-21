import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Address, AppNotification, UserProfile } from '../../types';

interface CustomersState {
  users: UserProfile[];
  addresses: Address[];
  notifications: AppNotification[];
  loading: boolean;
  error: string | null;
}

const initialState: CustomersState = {
  users: [],
  addresses: [],
  notifications: [],
  loading: true,
  error: null,
};

const customersSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    setUsers(state, action: PayloadAction<UserProfile[]>) {
      state.users = action.payload;
      state.loading = false;
    },
    setAddresses(state, action: PayloadAction<Address[]>) {
      state.addresses = action.payload;
    },
    setNotifications(state, action: PayloadAction<AppNotification[]>) {
      state.notifications = action.payload;
    },
    setCustomersError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const { setUsers, setAddresses, setNotifications, setCustomersError } =
  customersSlice.actions;
export default customersSlice.reducer;
