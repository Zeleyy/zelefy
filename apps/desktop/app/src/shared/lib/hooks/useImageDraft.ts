import { useState } from "react";
import { selectImage, toSrc } from "@/shared/lib/utils";

export type ImageDraft = string | null | undefined;
export type ImageAction = "clear" | "delete" | "restore";

export const useImageDraft = (currentSrc?: string | null) => {
    const [draft, setDraft] = useState<ImageDraft>(undefined);

    const action: ImageAction = draft
        ? "clear"
        : currentSrc
          ? draft === null
              ? "restore"
              : "delete"
          : "clear";

    const previewSrc =
        draft === null ? null : draft === undefined ? (currentSrc ?? null) : toSrc(draft);

    return {
        draft,
        action,
        previewSrc,
        canToggle: Boolean(currentSrc || draft),
        select: async () => {
            const selected = await selectImage();
            if (selected) setDraft(selected);
        },
        toggle: () => setDraft(draft === undefined && currentSrc ? null : undefined),
    };
};

export type ImageDraftState = ReturnType<typeof useImageDraft>;
