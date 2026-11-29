import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { queryClient } from "@/shared/api";
import { profileKeys } from "../api";
import { toProfile, type LocalProfile, type UpdateProfileRequest } from "./types";

export const useUpdateLocalProfile = () => {
    return useMutation({
        mutationFn: ({ profileId, update }: { profileId: number; update: UpdateProfileRequest }) =>
            invoke<LocalProfile>("update_local_profile", { profileId, update }),
        onSuccess: async (profile, { profileId }) => {
            queryClient.setQueryData(profileKeys.detail(profileId), toProfile(profile));
            await queryClient.invalidateQueries({ queryKey: profileKeys.links(profileId) });
        },
    });
};
