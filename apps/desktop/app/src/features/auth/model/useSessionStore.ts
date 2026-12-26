import { create } from "zustand";

interface SessionState {
    profileId: number;
    setProfileId: (profileId: number) => void;
    resetSession: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
    profileId: 0,
    setProfileId: (profileId) => set({ profileId }),
    resetSession: () => set({ profileId: 0 }),
}));
