import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import type { ProfileId, SocialLink } from "@zelefy/types";
import { profileKeys } from "../api";

export const useProfileLinks = (profileId?: ProfileId) => {
    return useQuery({
        queryKey: profileKeys.links(profileId!),
        queryFn: () => invoke<SocialLink[]>("get_local_profile_links", { profileId }),
        enabled: profileId !== undefined,
    });
};
