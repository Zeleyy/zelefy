import styles from "./VolumeControl.module.scss";
import { Flex } from "../../../primitives/Flex";
import { Button } from "../../../primitives/Button";
import { Slider } from "../../sliders";
import { Icon } from "../../../primitives";

export interface VolumeControlProps {
    isMuted?: boolean;
    volume?: number;
    onChange?: (volume: number) => void;
    onToggleMute?: () => void;
}

export const VolumeControl = ({
    isMuted = false,
    volume = 100,
    onChange,
    onToggleMute,
}: VolumeControlProps) => {
    const handleVolumeChange = (newVolume: number) => {
        onChange?.(newVolume);
    };

    return (
        <div className={styles.volumeWrapper}>
            <Flex
                direction="column"
                align="center"
                justify="center"
                gap="xs"
                className={styles.popover}
            >
                <output className={styles.value} aria-live="polite">
                    {isMuted ? 0 : volume}%
                </output>
                <Slider
                    value={isMuted ? 0 : volume}
                    max={100}
                    step={1}
                    onChange={handleVolumeChange}
                    orientation="vertical"
                />
            </Flex>

            <Button
                variant="ghost"
                radius="full"
                square
                colorScheme={{
                    color: isMuted ? "var(--danger)" : undefined,
                    colorHover: isMuted ? "var(--danger)" : undefined,
                }}
                onClick={onToggleMute}
                aria-label={isMuted ? "Unmute volume" : "Mute volume"}
            >
                <Icon
                    name={
                        isMuted || volume === 0
                            ? "player-volume-mute"
                            : volume < 50
                              ? "player-volume-low"
                              : "player-volume-high"
                    }
                    width={16}
                    height={16}
                />
            </Button>
        </div>
    );
};
