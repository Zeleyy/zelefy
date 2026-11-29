import { useCallback, type KeyboardEvent } from "react";

type ActivationOptions = {
    disabled?: boolean;
    preventSpaceScroll?: boolean;
};

export function useActivationKey<T extends HTMLElement = HTMLElement>(
    onActivate: (e: KeyboardEvent<T>) => void,
    { disabled = false, preventSpaceScroll = true }: ActivationOptions = {},
) {
    return useCallback(
        (e: KeyboardEvent<T>) => {
            if (disabled || e.repeat) return;

            const isEnter = e.key === "Enter";
            const isSpace = e.key === " " || e.key === "Spacebar";
            if (!isEnter && !isSpace) return;

            const tag = e.currentTarget.tagName;
            if (tag === "BUTTON" || tag === "INPUT") return;

            if (isSpace && preventSpaceScroll) e.preventDefault();

            onActivate(e);
        },
        [onActivate, disabled, preventSpaceScroll],
    );
}
