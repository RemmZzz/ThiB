import { create } from 'zustand';

interface AppStore {
  sidebarCompact: boolean;
  drawerOpen: boolean;
  toggleSidebar: () => void;
  setDrawerOpen: (open: boolean) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  sidebarCompact: false,
  drawerOpen: false,
  toggleSidebar: () => set((state) => ({ sidebarCompact: !state.sidebarCompact })),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
}));
