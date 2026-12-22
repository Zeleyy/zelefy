import styles from "./TrackHeroContent.module.scss";
import { useSeekProgress } from "../../../utils";
import { WaveformBar } from "../../media";
import { Button, Flex, Icon } from "../../primitives";

export interface TrackHeroContentProps {
    durationMs?: number;
    likesCount?: number;
    isSaving?: boolean;
    currentTime?: number;
    waveformData?: Uint16Array;
    onSeek?: (time: number) => void;
    onLikeClick?: () => void;
    onSaveClick?: () => void;
    onAddToPlaylistClick?: () => void;
    onAddToQueueClick?: () => void;
}

export const TrackHeroContent = ({
    durationMs,
    likesCount,
    isSaving = false,
    currentTime = 1,
    waveformData,
    onSeek,
    onLikeClick,
    onSaveClick,
    onAddToPlaylistClick,
    onAddToQueueClick,
}: TrackHeroContentProps) => {
    const { displayTime, safeDuration, handleTimeChange, handleSeekCommit } = useSeekProgress(
        currentTime,
        durationMs,
        onSeek,
    );

    return (
        <>
            <WaveformBar
                data={waveformData}
                time={displayTime}
                duration={safeDuration / 1000}
                onChange={handleTimeChange}
                onChangeEnd={handleSeekCommit}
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
                        <span>{likesCount ?? 0}</span>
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
        </>
    );
};
