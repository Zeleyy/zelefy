import { useState } from "react";
import { selectImage, toSrc } from "@/shared/lib/utils";
import type { ImageCrop, ImageKind } from "@/shared/types";
import { useModalStore } from "../stores";

export type ImageDraft = ImageCrop | null | undefined;
export type ImageAction = "clear" | "delete" | "restore";

export const useImageDraft = (currentSrc: string | null | undefined, kind: ImageKind) => {
    const [draft, setDraft] = useState<ImageDraft>(undefined);
    const openModal = useModalStore((s) => s.openModal);

    const action: ImageAction = draft
        ? "clear"
        : currentSrc
          ? draft === null
              ? "restore"
              : "delete"
          : "clear";

    const previewSrc =
        draft === null ? null : draft === undefined ? (currentSrc ?? null) : toSrc(draft.path);

    return {
        draft,
        action,
        previewSrc,
        cropView: draft ? { rect: draft.crop, size: draft.size } : undefined,
        canToggle: Boolean(currentSrc || draft),
        canEdit: Boolean(draft),
        select: async () => {
            const path = await selectImage();
            if (path) openModal("cropImage", { path, kind, onConfirm: setDraft });
        },
        edit: () => {
            if (draft)
                openModal("cropImage", {
                    path: draft.path,
                    kind,
                    initial: draft,
                    onConfirm: setDraft,
                });
        },
        toggle: () => setDraft(draft === undefined && currentSrc ? null : undefined),
    };
};

export type ImageDraftState = ReturnType<typeof useImageDraft>;
