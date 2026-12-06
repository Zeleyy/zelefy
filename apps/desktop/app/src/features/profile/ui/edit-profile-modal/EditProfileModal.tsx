import { useTranslation } from "react-i18next";
import { Button, Flex, Modal, SpinnerLoader } from "@zelefy/ui";
import type { ModalComponentProps } from "@/shared/lib/stores";
import {
    useProfile,
    useProfileLinks,
    useUpdateLocalLinks,
    useUpdateLocalProfile,
    type UpdateProfileRequest,
} from "@/entities/profile";
import { EditProfileForm, type EditProfileSubmit } from "./EditProfileForm";

const FORM_ID = "edit-profile-form";

export const EditProfileModal = ({ profileId, onClose }: ModalComponentProps<"editProfile">) => {
    const { t } = useTranslation();
    const { data: profile } = useProfile(profileId);
    const { data: links = [] } = useProfileLinks(profileId);
    const { mutateAsync: updateLocalProfileAsync, profilePending } = useUpdateLocalProfile();
    const { mutateAsync: updateLocalLinksAsync, isPending: linksPending } = useUpdateLocalLinks();

    const handleSubmit = async (payload: EditProfileSubmit) => {
        if (typeof profileId !== "number" || profilePending || linksPending) return;

        const tasks: Promise<unknown>[] = [];

        if (!isEmptyUpdate(payload.profile)) {
            tasks.push(updateLocalProfileAsync({ profileId, update: payload.profile }));
        }
        if (payload.links !== undefined) {
            tasks.push(updateLocalLinksAsync({ profileId, update: payload.links }));
        }

        if (tasks.length === 0) {
            onClose();
            return;
        }

        await Promise.allSettled(tasks);
        onClose();
    };

    return (
        <Modal
            title={t("modal.edit_profile.title")}
            maxWidth={800}
            open
            onOpenChange={(open) => !open && onClose()}
            actions={
                <Flex justify="flex-end" gap="sm">
                    <Button variant="secondary" onClick={onClose}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        type="submit"
                        form={FORM_ID}
                        disabled={
                            !profile ||
                            profilePending ||
                            linksPending ||
                            typeof profileId !== "number"
                        }
                    >
                        {t("common.save")}
                    </Button>
                </Flex>
            }
        >
            {profile ? (
                <EditProfileForm
                    id={FORM_ID}
                    profile={profile}
                    links={links}
                    onSubmit={(payload) => void handleSubmit(payload)}
                />
            ) : (
                <SpinnerLoader isLoading />
            )}
        </Modal>
    );
};

const isEmptyUpdate = (u: UpdateProfileRequest) => Object.values(u).every((x) => x === undefined);
