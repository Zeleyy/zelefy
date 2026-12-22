import type { PlayerTrack } from "@zelefy/types";
import { PlayerHero } from "../player-hero";
import { TrackHeroContent } from "../track-hero-content";

export interface TrackHeroProps {
    track?: PlayerTrack | null;
    isPlaying?: boolean;
    isSaving?: boolean;
    currentTime?: number;
    waveformData?: Uint16Array;
    onTogglePlay?: () => void;
    onSeek?: (time: number) => void;
    onLikeClick?: () => void;
    onSaveClick?: () => void;
    onAddToPlaylistClick?: () => void;
    onAddToQueueClick?: () => void;
    className?: string;
}

export const TrackHero = ({
    track,
    isPlaying = false,
    isSaving = false,
    currentTime = 1,
    waveformData,
    onTogglePlay,
    onSeek,
    onLikeClick,
    onSaveClick,
    onAddToPlaylistClick,
    onAddToQueueClick,
    className,
}: TrackHeroProps) => {
    return (
        <PlayerHero
            title={track?.title ?? "No track selected"}
            artist={track?.metadataArtist}
            seed={track?.title}
            coverSrc={track?.coverSrc}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            className={className}
        >
            <TrackHeroContent
                durationMs={track?.durationMs}
                likesCount={track?.likesCount}
                isSaving={isSaving}
                currentTime={currentTime}
                waveformData={waveformData}
                onSeek={onSeek}
                onLikeClick={onLikeClick}
                onSaveClick={onSaveClick}
                onAddToPlaylistClick={onAddToPlaylistClick}
                onAddToQueueClick={onAddToQueueClick}
            />
        </PlayerHero>
    );
};
