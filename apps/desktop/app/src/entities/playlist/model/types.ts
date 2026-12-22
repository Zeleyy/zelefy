import type { ImageSelection } from "@/shared/types";
import type { CursorPage, NullablePatch } from "@zelefy/types";

export type PlaylistId = string | number;

export interface Playlist {
    playlistId: number;
    title: string;
    coverPath: string | null;
    description: string | null;
    createdAt: string;
}

export interface PlaylistWithFirstTrackId extends Playlist {
    trackId: number | null;
}

export interface PlaylistStats {
    trackCount: number;
    totalDurationMs: number;
}

export interface NewPlaylist {
    title: string;
    description: string | null;
}

export interface NewPlaylistRequest extends NewPlaylist {
    trackId: number;
}

export interface UpdatePlaylistRequest {
    title?: string;
    description?: NullablePatch<string>;
    newCover?: NullablePatch<ImageSelection>;
}

export interface MoveTrackRequest {
    trackId: number;
    afterTrackId?: number | null;
    beforeTrackId?: number | null;
}

export interface PlaylistTrack {
    playlistId: number;
    trackId: number;
    position: number;
    addedAt: string;
}

export interface PlaylistTrackCursor {
    position: number;
}

export type PlaylistTracksPage = CursorPage<PlaylistTrack, PlaylistTrackCursor>;

export interface PlaylistCursor {
    playlistId: number;
    createdAt: string;
    rank?: number | null;
}

export interface PlaylistWithFirstTrackIds extends Playlist {
    trackIds: number[];
    hasMore: boolean;
    rank?: number | null;
}

export type PlaylistsPage = CursorPage<PlaylistWithFirstTrackIds, PlaylistCursor>;
