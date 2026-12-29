import type { ProfileId } from "@zelefy/types";

export const profileKeys = {
    all: ["profile"] as const,

    details: () => [...profileKeys.all, "detail"] as const,
    detail: (profileId: ProfileId) => [...profileKeys.details(), profileId] as const,
    stats: (profileId: ProfileId) => [...profileKeys.detail(profileId), "stats"] as const,
    links: (profileId: ProfileId) => [...profileKeys.detail(profileId), "links"] as const,

    batchs: () => [...profileKeys.all, "batch"] as const,
    batch: (ids: ProfileId[]) => [...profileKeys.batchs(), ids] as const,
};

export const profileMutationKeys = {
    all: ["profile"] as const,

    local: () => [...profileMutationKeys.all, "local"] as const,

    updateLocalProfile: () => [...profileMutationKeys.local(), "update-profile"] as const,
    updateLocalLinks: () => [...profileMutationKeys.local(), "update-links"] as const,
};
