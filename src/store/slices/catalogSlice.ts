import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Category, Product, PromoCode } from '../../types';

interface CatalogState {
  categories: Category[];
  products: Product[];
  promoCodes: PromoCode[];
  loading: boolean;
  seeded: boolean;
  error: string | null;
}

const initialState: CatalogState = {
  categories: [],
  products: [],
  promoCodes: [],
  loading: true,
  seeded: false,
  error: null,
};

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    setCategories(state, action: PayloadAction<Category[]>) {
      state.categories = action.payload;
    },
    setProducts(state, action: PayloadAction<Product[]>) {
      state.products = action.payload;
      state.loading = false;
    },
    setPromoCodes(state, action: PayloadAction<PromoCode[]>) {
      state.promoCodes = action.payload;
    },
    setSeeded(state, action: PayloadAction<boolean>) {
      state.seeded = action.payload;
    },
    setCatalogError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const {
  setCategories,
  setProducts,
  setPromoCodes,
  setSeeded,
  setCatalogError,
} = catalogSlice.actions;
export default catalogSlice.reducer;
