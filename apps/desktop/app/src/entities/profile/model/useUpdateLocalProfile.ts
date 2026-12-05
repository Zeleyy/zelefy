import { useIsMutating, useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { queryClient } from "@/shared/api";
import { profileKeys, profileMutationKeys } from "../api";
import { toProfile, type LocalProfile, type UpdateProfileRequest } from "./types";

export const useUpdateLocalProfile = () => {
    const mutationKey = profileMutationKeys.updateLocalProfile();
    const profilePending = useIsMutating({ mutationKey }) > 0;

    const mutation = useMutation({
        mutationKey,
        mutationFn: ({ profileId, update }: { profileId: number; update: UpdateProfileRequest }) =>
            invoke<LocalProfile>("update_local_profile", { profileId, update }),
        onSuccess: async (profile, { profileId }) => {
            queryClient.setQueryData(profileKeys.detail(profileId), toProfile(profile));
            await queryClient.invalidateQueries({ queryKey: profileKeys.links(profileId) });
        },
    });

    return {
        ...mutation,
        profilePending,
    };
};
