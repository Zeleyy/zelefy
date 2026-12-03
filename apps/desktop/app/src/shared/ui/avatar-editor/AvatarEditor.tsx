import { useTranslation } from "react-i18next";
import { Button, EditableAvatar, Flex } from "@zelefy/ui";
import type { ImageDraftState } from "@/shared/lib/hooks";

export const AvatarEditor = ({
    image,
    name,
    seed,
}: {
    image: ImageDraftState;
    name: string;
    seed: string;
}) => {
    const { t } = useTranslation();

    return (
        <Flex direction="column" gap="md">
            <EditableAvatar
                src={image.previewSrc ?? undefined}
                crop={image.cropView}
                alt={name}
                seed={seed}
                name={name}
                size="xl"
                action={t("modal.edit_profile.avatar.action")}
                onEditClick={() => (image.draft ? image.edit : image.select)()}
            />
            <Button
                variant="secondary"
                type="button"
                disabled={!image.canToggle}
                onClick={image.toggle}
            >
                {t(`modal.edit_profile.avatar.${image.action}`)}
            </Button>
        </Flex>
    );
};
