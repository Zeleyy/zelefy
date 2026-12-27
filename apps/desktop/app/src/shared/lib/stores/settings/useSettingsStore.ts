import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { tauriStorage } from "@/shared/lib/storage";
import { i18n, type Language } from "@/shared/config";

export const Theme = {
    dark: "dark",
    light: "light",
} as const;
export type Theme = (typeof Theme)[keyof typeof Theme];

export const COLOR_PRESETS = ["orange", "green", "purple", "blue"] as const;
export type ColorScheme = (typeof COLOR_PRESETS)[number] | "custom";

export const DEFAULT_CUSTOM_COLOR = "#ec4899";

export const applyColorScheme = (
    scheme: ColorScheme,
    customColor: string = DEFAULT_CUSTOM_COLOR,
) => {
    const root = document.documentElement;
    root.setAttribute("data-color-scheme", scheme);

    if (scheme === "custom") {
        root.style.setProperty("--brand", customColor);
    } else {
        root.style.removeProperty("--brand");
    }
};

interface SettingsState {
    theme?: Theme;
    colorScheme: ColorScheme;
    customColor: string;
    language?: Language;
    isSidebarMinified: boolean;
    isMuted: boolean;
    volume: number;

    _hasHydrated: boolean;

    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
    setColorScheme: (scheme: ColorScheme) => void;
    setCustomColor: (color: string) => void;
    setLanguage: (lang: Language) => void;
    toggleSidebar: () => void;
    setIsMuted: (isMuted: boolean) => void;
    setVolume: (volume: number) => void;

    setHasHydrated: (hasHydrated: boolean) => void;
}

type PersistedSettings = Pick<
    SettingsState,
    "theme" | "colorScheme" | "customColor" | "language" | "isSidebarMinified"
>;

export const useSettingsStore = create<SettingsState>()(
    persist<SettingsState, [], [], PersistedSettings>(
        (set, get) => ({
            theme: undefined,
            colorScheme: "orange",
            customColor: DEFAULT_CUSTOM_COLOR,
            language: undefined,
            isSidebarMinified: false,
            isMuted: false,
            volume: 50,

            _hasHydrated: false,

            toggleTheme: () => {
                const nextTheme = get().theme === Theme.dark ? Theme.light : Theme.dark;
                get().setTheme(nextTheme);
            },
            setTheme: (theme) => {
                document.documentElement.setAttribute("data-theme", theme);
                set({ theme });
            },
            setColorScheme: (colorScheme) => {
                applyColorScheme(colorScheme, get().customColor);
                set({ colorScheme });
            },
            setCustomColor: (customColor) => {
                applyColorScheme("custom", customColor);
                set({ customColor, colorScheme: "custom" });
            },

            setLanguage: (language) => {
                void i18n.changeLanguage(language);
                set({ language });
            },
            toggleSidebar: () => set((state) => ({ isSidebarMinified: !state.isSidebarMinified })),

            setIsMuted: (isMuted) => set({ isMuted: isMuted }),
            setVolume: (volume) => set({ volume: volume }),

            setHasHydrated: (hasHydrated) => set({ _hasHydrated: hasHydrated }),
        }),
        {
            name: "settings",
            partialize: (state) => ({
                theme: state.theme,
                colorScheme: state.colorScheme,
                customColor: state.customColor,
                language: state.language,
                isSidebarMinified: state.isSidebarMinified,
                isMuted: state.isMuted,
                volume: state.volume,
            }),
            storage: createJSONStorage(() => tauriStorage),
            onRehydrateStorage: () => (state) => {
                if (state) {
                    applyColorScheme(state.colorScheme, state.customColor);
                    state.setHasHydrated(true);
                }
            },
        },
    ),
);
