import styles from "./EditableCover.module.scss";
import type { ReactNode } from "react";
import clsx from "clsx";
import { Button } from "../../../primitives";
import { Cover, type CoverProps } from "../Cover";

export interface EditableCoverProps extends CoverProps {
    action?: ReactNode;
    onEditClick?: () => void;
}

export const EditableCover = ({ action, onEditClick, className, ...rest }: EditableCoverProps) => (
    <Cover className={clsx(styles.cover, className)} {...rest}>
        <div className={styles.overlay}>
            <Button variant="secondary" type="button" onClick={onEditClick}>
                {action}
            </Button>
        </div>
    </Cover>
);
