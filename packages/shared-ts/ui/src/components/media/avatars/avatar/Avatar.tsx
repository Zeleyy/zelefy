import styles from "./Avatar.module.scss";
import type { ReactNode } from "react";
import clsx from "clsx";
import { GradientImage, type ImageProps } from "../../../primitives";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface AvatarProps extends ImageProps {
    src?: string;
    alt?: string;
    seed?: string;
    name?: string;
    size?: AvatarSize;
    className?: string;
    children?: ReactNode;
}

const getInitials = (name?: string): string => {
    if (!name) return "";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
};

export const Avatar = ({
    src,
    alt,
    seed,
    name,
    size = "md",
    className,
    children,
    ...rest
}: AvatarProps) => {
    const initials = getInitials(name);

    return (
        <GradientImage
            src={src}
            seed={seed}
            alt={alt ?? name ?? "User avatar"}
            aspectRatio="1/1"
            className={clsx(styles.avatar, styles[`avatar--${size}`], className)}
            fallbackContent={<span className={styles.initials}>{initials}</span>}
            {...rest}
        >
            {children}
        </GradientImage>
    );
};
