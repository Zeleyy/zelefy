import styles from "./AppearanceSettings.module.scss";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Flex, Input } from "@zelefy/ui";
import { COLOR_PRESETS, DEFAULT_CUSTOM_COLOR, Theme, useSettingsStore } from "@/shared/lib/stores";
import { SettingsGroupTitle, SettingsSection } from "@/widgets/sections";
import { ThemePreview } from "./theme-preview";

export const AppearanceSettings = () => {
    const { t } = useTranslation();
    const currentTheme = useSettingsStore((s) => s.theme);
    const setTheme = useSettingsStore((s) => s.setTheme);
    const setColorScheme = useSettingsStore((s) => s.setColorScheme);
    const setCustomColor = useSettingsStore((s) => s.setCustomColor);
    const currentColorScheme = useSettingsStore((s) => s.colorScheme);
    const customColor = useSettingsStore((s) => s.customColor);

    const [custom, setCustom] = useState(customColor);

    const handleApplyCustomColor = useCallback(() => {
        const normalized = custom.startsWith("#") ? custom : `#${custom}`;

        if (!custom) {
            setCustomColor(DEFAULT_CUSTOM_COLOR);
            setCustom(DEFAULT_CUSTOM_COLOR);
        } else if (/^#[0-9A-Fa-f]{6}$/.test(normalized)) {
            setCustom(normalized);
            setCustomColor(normalized);
        } else {
            setCustom(customColor);
        }
    }, [custom, customColor, setCustom, setCustomColor]);

    return (
        <>
            <h1>{t("settings.appearance.title")}</h1>

            <SettingsSection
                icon="common-sparkles"
                title={t("settings.appearance.appearance.title")}
            >
                <SettingsGroupTitle title={t("settings.appearance.appearance.theme.title")}>
                    <Flex gap="xs">
                        {Object.values(Theme).map((theme) => (
                            <ThemePreview
                                key={theme}
                                theme={theme}
                                isActive={currentTheme === theme}
                                onSelect={setTheme}
                                title={t(`settings.appearance.appearance.theme.${theme}`)}
                            />
                        ))}
                    </Flex>
                </SettingsGroupTitle>

                <SettingsGroupTitle title={t("settings.appearance.appearance.color_scheme.title")}>
                    <div className={styles.grid}>
                        {COLOR_PRESETS.map((colorScheme) => (
                            <ThemePreview
                                key={colorScheme}
                                colorScheme={colorScheme}
                                isActive={currentColorScheme === colorScheme}
                                onSelect={setColorScheme}
                                title={t(
                                    `settings.appearance.appearance.color_scheme.${colorScheme}`,
                                )}
                            />
                        ))}

                        <ThemePreview
                            colorScheme="custom"
                            data-color-scheme="custom"
                            data-custom-color={customColor}
                            style={{ "--brand": customColor } as React.CSSProperties}
                            isActive={currentColorScheme === "custom"}
                            onSelect={setColorScheme}
                            title={
                                <Input
                                    value={custom}
                                    maxLength={7}
                                    placeholder={DEFAULT_CUSTOM_COLOR}
                                    className={styles.inputCustom}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        setCustom(value);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleApplyCustomColor();
                                            e.currentTarget.blur();
                                        } else if (e.key === "Escape") {
                                            setCustom(customColor);
                                            e.currentTarget.blur();
                                        }
                                    }}
                                />
                            }
                        />
                    </div>
                </SettingsGroupTitle>
            </SettingsSection>
        </>
    );
};
