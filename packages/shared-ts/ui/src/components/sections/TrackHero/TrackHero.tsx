import styles from "./TrackHero.module.scss";
import type { CSSProperties } from "react";
import clsx from "clsx";
import type { PlayerTrack } from "@zelefy/types";
import { Cover, WaveformBar } from "../../media";
import { Button, Flex, Icon } from "../../primitives";
import { useSeekProgress } from "../../../utils";

export interface TrackHeroProps {
    track?: PlayerTrack | null;
    isPlaying?: boolean;
    isSaving?: boolean;
    currentTime?: number;
    waveformData?: Uint16Array;
    onTogglePlay?: () => void;
    onSeek?: (time: number) => void;
    onTimeChange?: (time: number) => void;
    onSeekCommit?: (time: number) => void;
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
    const { displayTime, safeDuration, handleTimeChange, handleSeekCommit } = useSeekProgress(
        currentTime,
        track?.durationMs,
        onSeek,
    );

    return (
        <Flex
            as="section"
            align="stretch"
            gap="xl"
            className={clsx(styles.track, className)}
            style={{ "--cover-url": `url(${track?.coverSrc})` } as CSSProperties}
        >
            <Flex
                direction="column"
                gap="md"
                justify="space-between"
                fullWidth
                className={styles.track__body}
            >
                <Flex gap="xl" align="flex-start" className={styles.track__header}>
                    <Button
                        variant="primary"
                        size="large"
                        radius="full"
                        square
                        onClick={onTogglePlay}
                        className={styles.track__play}
                    >
                        <Icon
                            name={isPlaying ? "player-pause" : "player-play"}
                            width={38}
                            height={38}
                        />
                    </Button>

                    <Flex direction="column" className={styles.track__headerContainer}>
                        <h2 className={styles.track__title}>
                            {track?.title ?? "No track selected"}
                        </h2>
                        <p className={styles.track__artist}>
                            {track?.metadataArtist ?? "Unknown Artist"}
                        </p>
                    </Flex>
                </Flex>

                <WaveformBar
                    data={waveformData}
                    time={displayTime}
                    duration={safeDuration / 1000}
                    onChange={handleTimeChange}
                    onChangeEnd={handleSeekCommit}
                    className={styles.track__waveform}
                />

                <Flex gap="xs">
                    {onLikeClick !== undefined && (
                        <Button
                            variant="outline"
                            radius="full"
                            className={styles.track__likeButton}
                            onClick={onLikeClick}
                        >
                            <Icon name="player-heart" size={20} />
                            <span>{track?.likesCount ?? 0}</span>
                        </Button>
                    )}

                    <Button
                        variant="outline"
                        radius="full"
                        disabled={isSaving}
                        square
                        onClick={onSaveClick}
                    >
                        <Icon name={isSaving ? "action-refresh" : "action-save"} size={20} />
                    </Button>

                    <Button variant="outline" radius="full" square onClick={onAddToPlaylistClick}>
                        <Icon name="player-list-plus" size={20} />
                    </Button>

                    <Button variant="outline" radius="full" square onClick={onAddToQueueClick}>
                        <Icon name="player-list-end" size={20} />
                    </Button>
                </Flex>
            </Flex>

            <Cover
                src={track?.coverSrc ?? undefined}
                seed={track?.title}
                alt={track?.title ?? "No track selected"}
                size="xl"
                className={styles.track__cover}
            />
        </Flex>
    );
};
