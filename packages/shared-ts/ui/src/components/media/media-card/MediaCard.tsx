import styles from "./MediaCard.module.scss";
import { Flex } from "../../primitives";
import { CoverPlayOverlay } from "../covers";

export type MediaCardSize = "lg" | "xl";

export interface MediaCardProps {
    title: string;
    metadataArtist?: string | null;
    coverSrc?: string;
    size?: MediaCardSize;
    isPlaying?: boolean;
    onPlayClick?: () => void;
    onOpen?: () => void;
}

export const MediaCard = ({
    title,
    metadataArtist,
    coverSrc,
    size = "lg",
    isPlaying = false,
    onPlayClick,
    onOpen,
}: MediaCardProps) => {
    return (
        <Flex direction="column" gap="2xs" className={styles.card}>
            <CoverPlayOverlay
                src={coverSrc}
                alt={title}
                seed={title}
                isPlaying={isPlaying}
                onPlayClick={onPlayClick}
                onCoverClick={onOpen}
                size={size}
            />

            <Flex direction="column" className={styles.meta}>
                <span className={styles.title} onClick={onOpen} role="link" tabIndex={0}>
                    {title}
                </span>

                {metadataArtist && <p className={styles.artist}>{metadataArtist}</p>}
            </Flex>
        </Flex>
    );
};
