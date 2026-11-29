import styles from "./EditableAvatar.module.scss";
import type { ReactNode } from "react";
import clsx from "clsx";
import { Button } from "../../../primitives";
import { Avatar, type AvatarProps } from "../avatar";

export interface EditableAvatarProps extends AvatarProps {
    action?: ReactNode;
    onEditClick?: () => void;
}

export const EditableAvatar = ({
    action,
    onEditClick,
    className,
    ...rest
}: EditableAvatarProps) => (
    <Avatar className={clsx(styles.avatar, className)} {...rest}>
        <div className={styles.overlay}>
            <Button variant="secondary" size="small" type="button" onClick={onEditClick}>
                {action}
            </Button>
        </div>
    </Avatar>
);
