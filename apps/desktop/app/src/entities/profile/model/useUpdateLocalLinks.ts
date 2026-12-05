import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import type { UpdateSocialLinksReqwest } from "@zelefy/types";
import { queryClient } from "@/shared/api";
import { profileKeys, profileMutationKeys } from "../api";

export const useUpdateLocalLinks = () => {
    return useMutation({
        mutationKey: profileMutationKeys.updateLocalLinks(),
        mutationFn: ({
            profileId,
            update,
        }: {
            profileId: number;
            update: UpdateSocialLinksReqwest;
        }) => invoke("update_local_profile_links", { profileId, update }),
        onSuccess: async (_data, { profileId }) => {
            await queryClient.invalidateQueries({ queryKey: profileKeys.links(profileId) });
        },
    });
};
