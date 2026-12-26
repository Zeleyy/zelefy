import styles from "./HistoryTab.module.scss";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TrackId } from "@zelefy/types";
import { Button, EmptyState, Flex, Icon, SpinnerLoader } from "@zelefy/ui";
import { i18n } from "@/shared/config";
import { formatHistoryDate } from "@/shared/lib/utils";
import { confirm, useModalStore } from "@/shared/lib/stores";
import { InfiniteScrollFooter } from "@/shared/ui";
import { useClearHistory, useHistory } from "@/features/history";
import { useSessionStore } from "@/features/auth";
import { usePlayerStore } from "@/features/player";
import { HistoryTrackRow } from "./history-track-row";

export const HistoryTab = () => {
    const { t } = useTranslation();

    const profileId = useSessionStore((s) => s.profileId);
    const openModal = useModalStore((s) => s.openModal);
    const playTrack = usePlayerStore((s) => s.playTrack);

    const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error } =
        useHistory(profileId);
    const { mutate: clearHistory } = useClearHistory();

    const historyItems = useMemo(() => data?.pages.flatMap((p) => p.items) ?? [], [data]);

    const groupedHistory = useMemo(() => {
        const groups: {
            dateKey: string;
            date: Date;
            items: typeof historyItems;
        }[] = [];

        for (const item of historyItems) {
            const date = new Date(item.playedAt);
            const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

            const lastGroup = groups[groups.length - 1];
            if (lastGroup && lastGroup.dateKey === dateKey) {
                lastGroup.items.push(item);
            } else {
                groups.push({ dateKey, date, items: [item] });
            }
        }

        return groups;
    }, [historyItems]);

    const trackIds = useMemo<TrackId[]>(
        () => historyItems.map((item) => item.trackId),
        [historyItems],
    );

    const handlePlay = useCallback(
        (trackId: TrackId) => playTrack(trackId, trackIds),
        [playTrack, trackIds],
    );

    const handleAddToPlaylist = useCallback(
        (trackId: TrackId) => openModal("addToPlaylist", { trackId }),
        [openModal],
    );

    const handleClearHistory = useCallback(async () => {
        const ok = await confirm({
            title: t("library-collection.history.clear_confirm.title"),
            description: t("library-collection.history.clear_confirm.description"),
            confirmLabel: t("library-collection.history.clear_confirm.confirm"),
            cancelLabel: t("common.cancel"),
            variant: "danger",
        });
        if (!ok) return;
        clearHistory(profileId);
    }, [clearHistory, t, profileId]);

    return (
        <>
            <Flex justify="space-between" align="center">
                <h2>{t("library-collection.history.title")}</h2>

                {historyItems.length > 0 && (
                    <Button
                        variant="secondary"
                        size="small"
                        onClick={() => void handleClearHistory()}
                    >
                        <Icon name="action-delete" size={13} />
                        {t("library-collection.history.clear")}
                    </Button>
                )}
            </Flex>

            {isError ? (
                <EmptyState
                    title={t("library-collection.history.list.error")}
                    description={String(error)}
                />
            ) : isLoading ? (
                <Flex align="center" justify="center">
                    <SpinnerLoader isLoading />
                </Flex>
            ) : historyItems.length > 0 ? (
                groupedHistory.map((group) => (
                    <Flex as="section" direction="column" gap="md" key={group.dateKey}>
                        <h3 className={styles.dateHeader}>
                            {formatHistoryDate(group.date, i18n.language, t)}
                        </h3>

                        <Flex direction="column" gap="xs">
                            {group.items.map((item) => (
                                <HistoryTrackRow
                                    key={item.historyId}
                                    historyItem={item}
                                    onPlay={handlePlay}
                                    onAddToPlaylist={handleAddToPlaylist}
                                />
                            ))}
                        </Flex>
                    </Flex>
                ))
            ) : (
                <EmptyState title={t("library-collection.history.list.empty")} />
            )}

            <InfiniteScrollFooter
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                fetchNextPage={fetchNextPage}
            />
        </>
    );
};
