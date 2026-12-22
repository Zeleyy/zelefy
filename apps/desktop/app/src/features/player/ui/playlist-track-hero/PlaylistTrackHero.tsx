import { useCallback } from "react";
import type { PlayerTrack } from "@zelefy/types";
import { PlayerHero, PlaylistStats, TrackHeroContent } from "@zelefy/ui";
import { toSrc } from "@/shared/lib/utils";
import type { Playlist } from "@/entities/playlist";
import { usePlayerStore } from "../../model";

export interface PlaylistTrackHeroProps {
    playlist?: Playlist | null;
    track?: PlayerTrack | null;
    stats?: { count?: number; totalTime?: number } | null;

    isCurrentPlaylist?: boolean;

    onPlaylistPlay?: () => void;

    onTrackTogglePlay?: () => void;

    waveformData?: Uint16Array;
    isSaving?: boolean;
    onSeek?: (time: number) => void;
    onLikeClick?: () => void;
    onSaveClick?: () => void;
    onAddToPlaylistClick?: () => void;
    onAddToQueueClick?: () => void;

    className?: string;
}

export const PlaylistTrackHero = ({
    playlist,
    track,
    stats,
    isCurrentPlaylist = false,
    onPlaylistPlay,
    onTrackTogglePlay,
    waveformData,
    isSaving,
    onSeek,
    onLikeClick,
    onSaveClick,
    onAddToPlaylistClick,
    onAddToQueueClick,
    className,
}: PlaylistTrackHeroProps) => {
    const currentTime = usePlayerStore((s) => s.currentTime);
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    const seek = usePlayerStore((s) => s.seek);
    const togglePlay = usePlayerStore((s) => s.togglePlay);

    const handleTogglePlay = useCallback(() => {
        if (isCurrentPlaylist) {
            (onTrackTogglePlay ?? togglePlay)();
        } else {
            onPlaylistPlay?.();
        }
    }, [isCurrentPlaylist, onTrackTogglePlay, togglePlay, onPlaylistPlay]);

    const title = isCurrentPlaylist
        ? (track?.title ?? "No track")
        : (playlist?.title ?? "No playlist");

    const artist = isCurrentPlaylist ? track?.metadataArtist : undefined;
    const seed = isCurrentPlaylist ? track?.title : playlist?.title;

    const coverSrc = isCurrentPlaylist
        ? track?.coverSrc
        : (toSrc(playlist?.coverPath) ?? track?.coverSrc ?? undefined);

    return (
        <PlayerHero
            title={title}
            artist={artist}
            seed={seed}
            coverSrc={coverSrc}
            isPlaying={isCurrentPlaylist && isPlaying}
            onTogglePlay={handleTogglePlay}
            className={className}
        >
            {isCurrentPlaylist ? (
                <TrackHeroContent
                    durationMs={track?.durationMs}
                    likesCount={track?.likesCount}
                    waveformData={waveformData}
                    currentTime={currentTime}
                    isSaving={isSaving}
                    onSeek={onSeek ?? seek}
                    onLikeClick={onLikeClick}
                    onSaveClick={onSaveClick}
                    onAddToPlaylistClick={onAddToPlaylistClick}
                    onAddToQueueClick={onAddToQueueClick}
                />
            ) : (
                <PlaylistStats count={stats?.count} totalTime={stats?.totalTime} />
            )}
        </PlayerHero>
    );
};
