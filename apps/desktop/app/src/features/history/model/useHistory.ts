import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { useEnsureTracks } from "@/features/player";
import { historyKeys } from "../api";
import type { PlayHistoryCursor, PlayHistoryPage } from "./types";

export const useHistory = (profileId: number | null) => {
    const query = useInfiniteQuery({
        queryKey: historyKeys.feed(profileId!),
        queryFn: async ({ pageParam }: { pageParam: PlayHistoryCursor | null }) =>
            invoke<PlayHistoryPage>("get_history", { profileId, after: pageParam, limit: 20 }),
        initialPageParam: null as PlayHistoryCursor | null,
        getNextPageParam: (lastPage, allPages) => {
            const next = lastPage.nextCursor;
            if (!next) return undefined;
            const seen = allPages
                .slice(0, -1)
                .some((p) => p.nextCursor?.historyId == next.historyId);
            return seen ? undefined : next;
        },
        enabled: profileId !== null,
        placeholderData: keepPreviousData,
        staleTime: 60 * 1000,
    });

    const trackIds = query.data?.pages
        .flatMap((p) => p.items.map((i) => i.trackId))
        .filter((id): id is NonNullable<typeof id> => id != null);
    useEnsureTracks(trackIds ?? []);

    return query;
};
