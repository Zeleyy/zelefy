import styles from "./HistoryTrackRow.module.scss";
import { memo } from "react";
import { Link } from "react-router";
import clsx from "clsx";
import type { TrackId } from "@zelefy/types";
import { Button, Cover, Flex, Icon } from "@zelefy/ui";
import type { PlayHistory } from "@/features/history";
import { selectCurrentTrackId, usePlayerStore, useTrack } from "@/features/player";

interface HistoryTrackRowProps {
    historyItem: PlayHistory;
    onPlay: (trackId: TrackId) => void;
    onAddToPlaylist: (trackId: TrackId) => void;
}

export const HistoryTrackRow = memo(
    ({ historyItem, onPlay, onAddToPlaylist }: HistoryTrackRowProps) => {
        const { trackId } = historyItem;
        const { data: track } = useTrack(trackId);
        const isPlaying = usePlayerStore((s) => selectCurrentTrackId(s) === trackId);

        return (
            <Flex
                justify="space-between"
                align="center"
                className={clsx(styles.row, { [styles["row--playing"]]: isPlaying })}
                onClick={() => onPlay(trackId)}
            >
                <div className={styles.track}>
                    <Cover
                        alt={track?.title ?? ""}
                        seed={track?.title}
                        src={track?.coverSrc ?? undefined}
                        size="md"
                    />
                    <div className={styles.info}>
                        <Link
                            to={`/track/${trackId}`}
                            className={styles.title}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {track?.title}
                        </Link>
                        <span className={styles.artist}>{track?.metadataArtist}</span>
                    </div>
                </div>

                <Flex align="center" gap="sm">
                    <Flex align="center" gap="2xs" className={styles.actions}>
                        <Button
                            variant="ghost"
                            square
                            onClick={(e) => {
                                e.stopPropagation();
                                onAddToPlaylist(trackId);
                            }}
                        >
                            <Icon name="player-list-plus" size={18} />
                        </Button>
                    </Flex>

                    <span className={clsx(styles.center, styles.duration)}>
                        {new Date(historyItem.playedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </span>
                </Flex>
            </Flex>
        );
    },
);
