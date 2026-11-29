import styles from "./Cover.module.scss";
import type { ReactNode } from "react";
import clsx from "clsx";
import { GradientImage, type ImageProps } from "../../../primitives";

export type CoverSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface CoverProps extends ImageProps {
    src?: string;
    size?: CoverSize;
    seed?: string;
    alt?: string;
    className?: string;
    children?: ReactNode;
}

export const Cover = ({
    src,
    seed,
    size = "md",
    alt = "Track cover",
    className,
    children,
    ...rest
}: CoverProps) => (
    <GradientImage
        className={clsx(styles.cover, styles[`cover--${size}`], className)}
        src={src}
        seed={seed}
        aspectRatio="1/1"
        alt={alt}
        {...rest}
    >
        {children}
    </GradientImage>
);
