import styles from "./ThemePreview.module.scss";
import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import type { ColorScheme, Theme } from "@/shared/lib/stores";
import { useActivationKey } from "@/shared/lib/hooks";

type ThemePreviewProps = {
    title?: ReactNode;
    isActive?: boolean;
    style?: CSSProperties;
} & (
    | { theme: Theme; colorScheme?: never; onSelect?: (theme: Theme) => void }
    | { colorScheme: ColorScheme; theme?: never; onSelect?: (scheme: ColorScheme) => void }
);

export const ThemePreview = ({
    theme,
    colorScheme,
    title,
    isActive,
    onSelect,
    style,
}: ThemePreviewProps) => {
    const select = () => {
        if (theme) onSelect?.(theme);
        else onSelect?.(colorScheme);
    };
    const onKeyDown = useActivationKey(select);

    return (
        <div
            className={clsx(styles.preview, { [styles["preview--active"]]: isActive })}
            onClick={select}
            onKeyDown={onKeyDown}
            data-theme={theme}
            data-color-scheme={colorScheme}
            data-focusable
            tabIndex={0}
            style={style}
        >
            <div className={styles.frame}>
                <div className={styles.titlebar}>
                    <div className={styles.search} />
                </div>

                <div className={styles.body}>
                    <div className={styles.sidebar}>
                        <div className={clsx(styles.nav, styles["nav--active"])} />
                        <div className={styles.nav} />
                        <div className={styles.nav} />
                    </div>

                    <div className={styles.main}>
                        <div className={styles.header}>
                            <div className={styles.track}>
                                <div className={styles.title} />
                                <div className={styles.progress}>
                                    <div className={styles.active} />
                                </div>
                            </div>
                            <div className={styles.image} />
                        </div>
                    </div>
                </div>
            </div>

            {title && <span className={styles.preview__title}>{title}</span>}
        </div>
    );
};
