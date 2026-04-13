import { create } from 'zustand';
import { GroceryItem } from '@/types';

interface GroceryState {
  items: GroceryItem[];
  setItems: (items: GroceryItem[]) => void;
  updateItem: (updated: GroceryItem) => void;
}

export const useGroceryStore = create<GroceryState>((set) => ({
  items: [],
  setItems: (items) => set({ items }),
  updateItem: (updated) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === updated.id ? updated : item)),
    })),
}));
