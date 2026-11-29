import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import type { ProfileId, ProfileStats } from "@zelefy/types";
import { profileKeys } from "../api";

export const useProfileStats = (profileId?: ProfileId) => {
    return useQuery({
        queryKey: profileKeys.stats(profileId!),
        queryFn: () => invoke<ProfileStats | null>("get_local_profile_stats", { profileId }),
        enabled: profileId !== undefined,
    });
};
