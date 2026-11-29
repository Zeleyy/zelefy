import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import styles from "./PlaylistList.module.scss";
import { Button, Flex, Icon } from "../../primitives";

interface PlaylistListProps {
    title?: React.ReactNode;
    more?: React.ReactNode;
    children: React.ReactNode;
    layout?: "row" | "grid";
    minColumnWidth?: number | string;
    className?: string;
    onMoreClick?: () => void;
    /** Показывать стрелки для row-карусели (по умолчанию true) */
    carouselControls?: boolean;
}

export const PlaylistList = ({
    title,
    more,
    children,
    layout = "row",
    minColumnWidth = 188,
    className,
    onMoreClick,
    carouselControls = true,
}: PlaylistListProps) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    const [canScrollPrev, setCanScrollPrev] = useState(false);
    const [canScrollNext, setCanScrollNext] = useState(false);

    const isRow = layout === "row";

    const updateScrollState = useCallback(() => {
        const el = scrollRef.current;
        if (!el) return;
        const { scrollLeft, scrollWidth, clientWidth } = el;
        setCanScrollPrev(scrollLeft > 1);
        setCanScrollNext(scrollLeft + clientWidth < scrollWidth - 1);
    }, []);

    useEffect(() => {
        if (!isRow) return;
        const el = scrollRef.current;
        if (!el) return;

        updateScrollState();

        const ro = new ResizeObserver(updateScrollState);
        ro.observe(el);

        // пересчёт при изменении количества/ширины детей
        const mo = new MutationObserver(updateScrollState);
        mo.observe(el, { childList: true, subtree: true, attributes: true });

        return () => {
            ro.disconnect();
            mo.disconnect();
        };
    }, [isRow, updateScrollState, children]);

    const scrollBy = (dir: 1 | -1) => {
        const el = scrollRef.current;
        if (!el) return;
        el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
    };

    const showControls = isRow && carouselControls && (canScrollPrev || canScrollNext);

    return (
        <Flex direction="column" gap="sm">
            <Flex align="center" justify="space-between">
                {title && <h3>{title}</h3>}
                <Flex align="center" gap="xs">
                    {more && (
                        <Button
                            variant="ghost"
                            size="small"
                            onClick={onMoreClick}
                            colorScheme={{ bgColorHover: "transparent" }}
                        >
                            {more}
                        </Button>
                    )}
                </Flex>
            </Flex>

            <Flex align="center" className={styles.carousel}>
                <div
                    ref={scrollRef}
                    className={clsx(styles.list, styles[`list--${layout}`], className)}
                    onScroll={isRow ? updateScrollState : undefined}
                    data-prev={canScrollPrev || undefined}
                    data-next={canScrollNext || undefined}
                    style={
                        {
                            "--card-min":
                                typeof minColumnWidth === "number"
                                    ? `${minColumnWidth}px`
                                    : minColumnWidth,
                        } as React.CSSProperties
                    }
                >
                    {children}
                </div>

                {showControls && (
                    <Flex
                        align="center"
                        justify="space-between"
                        className={styles.controls}
                        fullWidth
                    >
                        <Button
                            type="button"
                            variant="secondary"
                            radius="full"
                            square
                            onClick={() => scrollBy(-1)}
                            className={clsx(styles.button, { [styles.hide]: !canScrollPrev })}
                            aria-label="Prev"
                        >
                            <Icon name="common-chevron-left" size={20} />
                        </Button>

                        <Button
                            type="button"
                            variant="secondary"
                            radius="full"
                            square
                            className={clsx(styles.button, { [styles.hide]: !canScrollNext })}
                            onClick={() => scrollBy(1)}
                            aria-label="Next"
                        >
                            <Icon name="common-chevron-right" size={20} />
                        </Button>
                    </Flex>
                )}
            </Flex>
        </Flex>
    );
};
