import styles from "./ImageCropModal.module.scss";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Cropper, { type Area } from "react-easy-crop";
import { Button, Flex, Modal, Slider } from "@zelefy/ui";
import { toSrc } from "@/shared/lib/utils";
import { IMAGE_CROP_CONFIG, type ImageCrop } from "@/shared/types";
import type { ModalComponentProps } from "@/shared/lib/stores";

export const ImageCropModal = ({
    path,
    kind,
    initial,
    onConfirm,
    onClose,
}: ModalComponentProps<"cropImage">) => {
    const { t } = useTranslation();

    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const area = useRef<Area | null>(null);
    const size = useRef<ImageCrop["size"] | null>(initial?.size ?? null);

    const initialPercent = initial && {
        x: (initial.crop.x / initial.size.width) * 100,
        y: (initial.crop.y / initial.size.height) * 100,
        width: (initial.crop.width / initial.size.width) * 100,
        height: (initial.crop.height / initial.size.height) * 100,
    };

    const { aspect, round } = IMAGE_CROP_CONFIG[kind];

    const handleConfirm = () => {
        if (!area.current || !size.current) return;
        const { width: W, height: H } = size.current;
        const x = Math.min(Math.max(0, Math.round(area.current.x)), W - 1);
        const y = Math.min(Math.max(0, Math.round(area.current.y)), H - 1);
        const width = Math.min(Math.round(area.current.width), W - x);
        const height = Math.min(Math.round(area.current.height), H - y);
        onConfirm({ path, size: size.current, crop: { x, y, width, height } });
    };

    return (
        <Modal
            title={t("modal.image_crop.title")}
            open
            onOpenChange={(open) => !open && onClose()}
            actions={
                <Flex justify="flex-end" gap="sm">
                    <Button variant="secondary" type="button" onClick={onClose}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="button"
                        onClick={() => {
                            handleConfirm();
                            onClose();
                        }}
                    >
                        {t("common.apply")}
                    </Button>
                </Flex>
            }
        >
            <div className={styles.stage}>
                <Cropper
                    image={toSrc(path) ?? undefined}
                    crop={crop}
                    zoom={zoom}
                    minZoom={1}
                    maxZoom={5}
                    aspect={aspect}
                    cropShape={round ? "round" : "rect"}
                    showGrid={!round}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    initialCroppedAreaPercentages={initialPercent}
                    onMediaLoaded={(m) => {
                        size.current = { width: m.naturalWidth, height: m.naturalHeight };
                    }}
                    onCropComplete={(_, pixels) => {
                        area.current = pixels;
                    }}
                />
            </div>
            <Slider min={1} max={5} onChange={(value) => setZoom(value)} step={0.01} value={zoom} />
        </Modal>
    );
};
