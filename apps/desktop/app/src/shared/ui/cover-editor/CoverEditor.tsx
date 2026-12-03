import { useTranslation } from "react-i18next";
import { Button, EditableCover, Flex } from "@zelefy/ui";
import type { ImageDraftState } from "@/shared/lib/hooks";

export const CoverEditor = ({
    image,
    alt,
    seed,
}: {
    image: ImageDraftState;
    alt: string;
    seed: string;
}) => {
    const { t } = useTranslation();

    return (
        <Flex direction="column" gap="md">
            <EditableCover
                src={image.previewSrc ?? undefined}
                crop={image.cropView}
                alt={alt}
                seed={seed}
                size="xl"
                action={t("modal.edit_track.cover.action")}
                onEditClick={() => (image.draft ? image.edit : image.select)()}
            />

            <Button
                variant="secondary"
                type="button"
                disabled={!image.canToggle}
                onClick={image.toggle}
            >
                {t(`modal.edit_track.cover.${image.action}`)}
            </Button>
        </Flex>
    );
};
