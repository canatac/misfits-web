"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface KeyboardShortcutsHelpState {
  isOpen: boolean;
  openHelp: () => void;
  closeHelp: () => void;
  toggleHelp: () => void;
}

export const useKeyboardShortcutsHelpStore = create<KeyboardShortcutsHelpState>()(
  persist(
    (set) => ({
      isOpen: false,
      openHelp: () => set({ isOpen: true }),
      closeHelp: () => set({ isOpen: false }),
      toggleHelp: () => set((state) => ({ isOpen: !state.isOpen })),
    }),
    {
      name: "keyboard-shortcuts-help",
      partialize: (state) => ({ isOpen: state.isOpen }),
    }
  )
);