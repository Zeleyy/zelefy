import styles from "./PlayerHero.module.scss";
import type { CSSProperties, ReactNode } from "react";
import clsx from "clsx";
import { Cover } from "../../media";
import { Button, Flex, Icon } from "../../primitives";

export interface PlayerHeroProps {
    title?: string;
    artist?: string | null;
    seed?: string;
    coverSrc?: string | null;
    isPlaying?: boolean;
    onTogglePlay?: () => void;
    children: ReactNode;
    className?: string;
}

export const PlayerHero = ({
    title,
    artist,
    coverSrc,
    seed,
    isPlaying = false,
    onTogglePlay,
    children,
    className,
}: PlayerHeroProps) => {
    return (
        <Flex
            as="section"
            align="stretch"
            gap="xl"
            className={clsx(styles.player, className)}
            style={{ "--cover-url": `url(${coverSrc})` } as CSSProperties}
        >
            <Flex
                direction="column"
                gap="md"
                justify="space-between"
                fullWidth
                className={styles.player__body}
            >
                <Flex gap="xl" align="flex-start" className={styles.player__header}>
                    <Button
                        variant="primary"
                        size="large"
                        radius="full"
                        square
                        onClick={onTogglePlay}
                        className={styles.player__play}
                    >
                        <Icon
                            name={isPlaying ? "player-pause" : "player-play"}
                            width={38}
                            height={38}
                        />
                    </Button>

                    <Flex direction="column" className={styles.player__headerContainer}>
                        <h2 className={styles.player__title}>{title ?? "No title"}</h2>
                        {artist && <p className={styles.player__artist}>{artist}</p>}
                    </Flex>
                </Flex>

                {children}
            </Flex>

            <Cover
                src={coverSrc ?? undefined}
                seed={seed}
                alt={title ?? "No player selected"}
                size="xl"
                className={styles.player__cover}
            />
        </Flex>
    );
};
