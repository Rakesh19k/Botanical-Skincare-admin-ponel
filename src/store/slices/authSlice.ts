import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { FULFILLMENT_HUBS } from '../../data/seed';
import { AdminUserState } from '../../types';

interface AuthState {
  authReady: boolean;
  user: AdminUserState | null;
  isAuthorizedAdmin: boolean;
  accessDenied: boolean;
  selectedHub: string;
  authError: string | null;
}

const initialState: AuthState = {
  authReady: false,
  user: null,
  isAuthorizedAdmin: false,
  accessDenied: false,
  selectedHub: FULFILLMENT_HUBS[0],
  authError: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthResolved(
      state,
      action: PayloadAction<{
        user: AdminUserState | null;
        isAuthorizedAdmin: boolean;
        accessDenied: boolean;
      }>
    ) {
      state.authReady = true;
      state.user = action.payload.user;
      state.isAuthorizedAdmin = action.payload.isAuthorizedAdmin;
      state.accessDenied = action.payload.accessDenied;
      state.authError = null;
    },
    setSelectedHub(state, action: PayloadAction<string>) {
      state.selectedHub = action.payload;
    },
    setAuthError(state, action: PayloadAction<string | null>) {
      state.authError = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.isAuthorizedAdmin = false;
      state.accessDenied = false;
      state.authError = null;
    },
  },
});

export const { setAuthResolved, setSelectedHub, setAuthError, clearAuth } = authSlice.actions;
export default authSlice.reducer;
