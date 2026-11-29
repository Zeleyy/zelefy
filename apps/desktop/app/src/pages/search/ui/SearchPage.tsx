import { useTranslation } from "react-i18next";
import { Outlet, useMatch, useNavigate, useSearchParams } from "react-router";
import { EmptyState, Flex, Tabs } from "@zelefy/ui";
import { isSearchTab, useSearchStore, useSearchTabStore } from "@/shared/lib/stores";
import { useDebounce } from "@/shared/lib/hooks";
import { useActiveServer } from "@/entities/server";
import type { SearchType } from "../model";
import { useCallback } from "react";

export type SearchSource = "all" | "local" | "remote";

const parseSource = (v: string | null): SearchSource =>
    v === "local" || v === "remote" ? v : "all";

export const SearchPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();

    const typeParam = useMatch("/search/:type")?.params.type;
    const type: SearchType = isSearchTab(typeParam) ? typeParam : "tracks";
    const source = parseSource(params.get("source"));

    const setLastTab = useSearchTabStore((s) => s.setLastTab);
    const q = useSearchStore((s) => s.q);
    const debouncedQ = useDebounce(q, 500, "");
    const { data: activeServer } = useActiveServer();

    const trimmedQ = q.trim();
    const trimmedDebouncedQ = debouncedQ.trim();
    const isTyping = trimmedQ !== trimmedDebouncedQ;
    const hasDebouncedQuery = trimmedDebouncedQ.length > 0;

    const handleSourceChange = useCallback(
        (next: SearchSource) =>
            setParams(
                (prev) => {
                    if (next === "all") prev.delete("source");
                    else prev.set("source", next);
                    return prev;
                },
                { replace: true },
            ),
        [setParams],
    );

    const handleTypeChange = useCallback(
        async (next: SearchType) => {
            setLastTab(next);
            await navigate({ pathname: `/search/${next}`, search: params.toString() });
        },
        [setLastTab, navigate, params],
    );

    return (
        <Flex direction="column" align="center" gap="lg">
            <Flex direction="column" align="center" gap="xs">
                <Tabs<SearchSource>
                    tabs={[
                        { label: t("search.source.all"), value: "all" },
                        { label: t("search.source.local"), value: "local" },
                        { label: activeServer?.serverName ?? "", value: "remote" },
                    ]}
                    active={source}
                    onTabClick={handleSourceChange}
                />

                {hasDebouncedQuery && source !== "remote" && (
                    <Tabs<SearchType>
                        variant="primary"
                        shape="underline"
                        tabs={[
                            { label: t("search.type.tracks"), value: "tracks" },
                            { label: t("search.type.playlists"), value: "playlists" },
                            { label: t("search.type.users"), value: "users" },
                        ]}
                        active={type}
                        onTabClick={(value) => void handleTypeChange(value)}
                    />
                )}
            </Flex>

            {!trimmedQ ? (
                <EmptyState title={t("search.start")} />
            ) : source === "remote" ? (
                <EmptyState title={t("common.in_development")} />
            ) : (
                <Outlet context={{ query: trimmedDebouncedQ, source, isTyping }} />
            )}
        </Flex>
    );
};
