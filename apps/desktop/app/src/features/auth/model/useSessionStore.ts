import { create } from "zustand";
import type { ProfileId } from "@zelefy/types";

interface SessionState {
    profileId: ProfileId;
    setProfileId: (profileId: ProfileId) => void;
    resetSession: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
    profileId: 0,
    setProfileId: (profileId) => set({ profileId }),
    resetSession: () => set({ profileId: 0 }),
}));
