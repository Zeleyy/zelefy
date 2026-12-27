import styles from "./Titlebar.module.scss";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useTranslation } from "react-i18next";
import { Button, Flex, Icon } from "@zelefy/ui";
import { Theme, useSettingsStore } from "@/shared/lib/stores";
import { useBlurOnOutsideClick, useHistoryNavigation } from "../model";
import { TasksDrawer } from "@/features/task";
import { useState } from "react";
import { Search } from "./Search";

export const Titlebar = () => {
    const { t } = useTranslation();
    const appWindow = getCurrentWindow();
    const currentTheme = useSettingsStore((state) => state.theme);
    const toggleTheme = useSettingsStore((state) => state.toggleTheme);

    const handleTitlebarMouseDown = useBlurOnOutsideClick();
    const { canGoBack, canGoForward, goBack, goForward } = useHistoryNavigation();

    const [isTasksOpen, setIsTasksOpen] = useState(false);

    return (
        <>
            <header
                className={styles.titlebar}
                data-tauri-drag-region
                onMouseDown={handleTitlebarMouseDown}
            >
                <Flex gap="xs" data-tauri-drag-region>
                    <div className={styles.brand} data-tauri-drag-region>
                        <Icon name="zelefy" width={22} height={22} color="var(--primary)" />
                        <span>Zelefy Desktop</span>
                    </div>

                    <Flex gap="2xs" data-tauri-drag-region>
                        <Button
                            variant="ghost"
                            aria-label={t("titlebar.back")}
                            onClick={() => void goBack()}
                            disabled={!canGoBack}
                            square
                        >
                            <Icon name="navigation-chevron-left" width={17} height={17} />
                        </Button>

                        <Button
                            variant="ghost"
                            aria-label={t("titlebar.forward")}
                            onClick={() => void goForward()}
                            disabled={!canGoForward}
                            square
                        >
                            <Icon name="navigation-chevron-right" width={17} height={17} />
                        </Button>
                    </Flex>
                </Flex>

                <Search />

                <Flex gap="2xs" justify="center" align="center" data-tauri-drag-region>
                    <Button
                        variant="ghost"
                        onClick={() => {
                            setIsTasksOpen((prev) => !prev);
                        }}
                        aria-label={t("titlebar.jobs")}
                        square
                    >
                        <Icon name="common-list-clock" width={16} height={16} />
                    </Button>

                    <Button
                        variant="ghost"
                        square
                        onClick={toggleTheme}
                        aria-label={
                            currentTheme === Theme.dark
                                ? t("titlebar.theme.switch_to_light")
                                : t("titlebar.theme.switch_to_dark")
                        }
                    >
                        <Icon
                            name={currentTheme === Theme.dark ? "common-sun" : "common-moon"}
                            width={16}
                            height={16}
                        />
                    </Button>

                    <div className={styles.divider} data-tauri-drag-region />

                    <Button
                        variant="ghost"
                        onClick={() => void appWindow.minimize()}
                        aria-label={t("titlebar.minimize")}
                        square
                    >
                        <Icon name="window-minimize" width={15} height={15} />
                    </Button>

                    <Button
                        variant="ghost"
                        onClick={() => void appWindow.toggleMaximize()}
                        aria-label={t("titlebar.maximize")}
                        square
                    >
                        <Icon name="window-maximize" width={12} height={12} />
                    </Button>

                    <Button
                        variant="ghost"
                        onClick={() => void appWindow.close()}
                        colorScheme={{
                            colorHover: "white",
                            bgColorHover: "var(--danger)",
                        }}
                        aria-label={t("titlebar.close")}
                        square
                    >
                        <Icon name="action-close" width={16} height={16} />
                    </Button>
                </Flex>
            </header>

            <TasksDrawer
                open={isTasksOpen}
                onOpenChange={(open) => {
                    setIsTasksOpen(open);
                }}
            />
        </>
    );
};
