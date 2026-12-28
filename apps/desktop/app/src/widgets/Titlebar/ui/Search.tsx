import styles from "./Titlebar.module.scss";
import { useCallback, type ChangeEvent, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import clsx from "clsx";
import { Button, Flex, Icon, Input } from "@zelefy/ui";
import { MIN_QUERY_LENGTH, useSearchHistoryStore, useSearchStore } from "@/shared/lib/stores";

const SEARCH_PATH = "/search";

export const Search = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const q = useSearchStore((s) => s.q);
    const setQ = useSearchStore((s) => s.setQ);
    const history = useSearchHistoryStore((s) => s.queries);
    const removeQuery = useSearchHistoryStore((s) => s.removeQuery);
    const clearHistory = useSearchHistoryStore((s) => s.clearHistory);
    const addQuery = useSearchHistoryStore((s) => s.addQuery);

    const goSearch = useCallback(() => {
        if (pathname !== SEARCH_PATH) void navigate(SEARCH_PATH);
    }, [pathname, navigate]);

    const handleChange = useCallback(
        (e: ChangeEvent<HTMLInputElement>) => {
            const value = e.target.value;
            setQ(value);
            if (value) goSearch();
        },
        [setQ, goSearch],
    );

    const handleKeyDown = useCallback(
        (e: KeyboardEvent<HTMLInputElement>) => {
            if (e.key === "Enter") {
                if (q.trim().length >= MIN_QUERY_LENGTH) addQuery(q);
                goSearch();
                e.currentTarget.blur();
            } else if (e.key === "Escape") {
                e.currentTarget.blur();
            }
        },
        [q, goSearch, addQuery],
    );

    return (
        <div
            className={clsx(styles.searchWrapper, {
                [styles["search__history"]]: history.length > 0,
            })}
            data-tauri-drag-region
        >
            <Input
                id="titlebar-search"
                name="search"
                placeholder={t("titlebar.search.placeholder")}
                leftIcon={<Icon name="common-search" width={17} height={17} />}
                value={q}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
            />

            <div className={styles.search__dropdown}>
                <Flex direction="column" gap="2xs">
                    <Flex align="center" justify="space-between">
                        <h4 className={styles.search__title}>
                            {t("titlebar.search.recent.title")}
                        </h4>
                        <Button variant="ghost" size="small" onClick={clearHistory}>
                            {t("titlebar.search.recent.clear")}
                        </Button>
                    </Flex>

                    {history.map((item) => (
                        <Button
                            key={item}
                            variant="ghost"
                            className={styles.search__query}
                            onClick={() => {
                                setQ(item);
                                goSearch();
                            }}
                        >
                            <span>{item}</span>

                            <Button
                                variant="ghost"
                                size="small"
                                square
                                onClick={() => removeQuery(item)}
                                className={styles.search__action}
                            >
                                <Icon name="action-close" />
                            </Button>
                        </Button>
                    ))}
                </Flex>
            </div>
        </div>
    );
};
