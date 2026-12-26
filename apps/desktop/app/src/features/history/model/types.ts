import type { CursorPage } from "@zelefy/types";

export interface PlayHistory {
    historyId: number;
    profileId: number;
    trackId: number;
    playedAt: string;
    listenedMs: number;
}

export interface PlayHistoryCursor {
    historyId: number;
    playedAt: string;
}

export type PlayHistoryPage = CursorPage<PlayHistory, PlayHistoryCursor>;
