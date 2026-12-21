import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DashboardTab, RouteView, ThemeMode } from '../../types';

function readInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('verdea-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

interface UiState {
  activeView: RouteView;
  activeTab: DashboardTab;
  theme: ThemeMode;
  toastMessage: string | null;
  restockModalOpen: boolean;
  addProductModalOpen: boolean;
}

const initialState: UiState = {
  activeView: 'dashboard',
  activeTab: 'orders',
  theme: readInitialTheme(),
  toastMessage: null,
  restockModalOpen: false,
  addProductModalOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveView(state, action: PayloadAction<RouteView>) {
      state.activeView = action.payload;
    },
    setActiveTab(state, action: PayloadAction<DashboardTab>) {
      state.activeTab = action.payload;
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
    },
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
    },
    showToast(state, action: PayloadAction<string>) {
      state.toastMessage = action.payload;
    },
    dismissToast(state) {
      state.toastMessage = null;
    },
    setRestockModalOpen(state, action: PayloadAction<boolean>) {
      state.restockModalOpen = action.payload;
    },
    setAddProductModalOpen(state, action: PayloadAction<boolean>) {
      state.addProductModalOpen = action.payload;
    },
  },
});

export const {
  setActiveView,
  setActiveTab,
  setTheme,
  toggleTheme,
  showToast,
  dismissToast,
  setRestockModalOpen,
  setAddProductModalOpen,
} = uiSlice.actions;
export default uiSlice.reducer;
