export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface ImageSelection {
    path: string;
    crop: CropRect;
}

export interface ImageCrop extends ImageSelection {
    size: {
        width: number;
        height: number;
    };
}

export type ImageKind = "avatar" | "banner" | "cover";

export interface ImageCropModalProps {
    path: string;
    kind: ImageKind;
    initial?: ImageCrop;
    onConfirm: (v: ImageCrop) => void;
}

export const IMAGE_CROP_CONFIG = {
    avatar: { aspect: 1, round: true },
    banner: { aspect: 3 / 1, round: false },
    cover: { aspect: 1, round: false },
} as const;
