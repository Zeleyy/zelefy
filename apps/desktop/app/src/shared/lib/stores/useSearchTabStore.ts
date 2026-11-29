import { create } from "zustand";

export const SEARCH_TABS = ["tracks", "playlists", "users"] as const;
export type SearchTab = (typeof SEARCH_TABS)[number];

export const isSearchTab = (v: string | undefined | null): v is SearchTab =>
    SEARCH_TABS.includes(v as SearchTab);

interface SearchTabState {
    lastTab: SearchTab;
    setLastTab: (tab: SearchTab) => void;
}

export const useSearchTabStore = create<SearchTabState>((set) => ({
    lastTab: "tracks",
    setLastTab: (tab) => set({ lastTab: tab }),
}));
