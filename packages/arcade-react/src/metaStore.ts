import { create } from 'zustand';

export interface MetaState {
  /** Muted state mirrored by game namespace for HUD and shared settings UI. */
  muted: Record<string, boolean>;
  setMuted: (namespace: string, muted: boolean) => void;
}

/** Small shared UI/meta store. Per-frame simulation state never lives here. */
export const useMetaStore = create<MetaState>()((set) => ({
  muted: {},
  setMuted: (namespace, muted) =>
    set((state) => ({ muted: { ...state.muted, [namespace]: muted } })),
}));
