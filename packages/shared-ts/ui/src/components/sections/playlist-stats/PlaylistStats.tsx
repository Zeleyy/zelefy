import styles from "./PlaylistStats.module.scss";
import { formatTime } from "../../../utils";
import { Flex } from "../../primitives";

export interface PlaylistStatsProps {
    count?: number;
    totalTime?: number;
}

export const PlaylistStats = ({ count = 0, totalTime = 0 }: PlaylistStatsProps) => {
    return (
        <Flex>
            <Flex direction="column" align="center" className={styles.stats}>
                <div className={styles.stats__count}>{count}</div>
                <div className={styles.stats__subtitle}>track</div>
                <div className={styles.stats__time}>{formatTime(totalTime / 1000)}</div>
            </Flex>
        </Flex>
    );
};
