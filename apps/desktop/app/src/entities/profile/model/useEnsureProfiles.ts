import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ProfileId } from "@zelefy/types";
import { queryClient } from "@/shared/api";
import { fetchLocalProfiles, fetchServerProfiles, profileKeys } from "../api";

export const useEnsureProfiles = (ids: ProfileId[]) => {
    const sortedIds = [...new Set(ids)].sort((a, b) => String(a).localeCompare(String(b)));

    return useQuery({
        queryKey: profileKeys.batch(sortedIds),
        queryFn: async () => {
            const missing = sortedIds.filter(
                (id) => queryClient.getQueryData(profileKeys.detail(id)) === undefined,
            );
            const localIds = missing.filter((id): id is number => typeof id === "number");
            const serverIds = missing.filter((id): id is string => typeof id === "string");

            const [local, server] = await Promise.all([
                localIds.length ? fetchLocalProfiles(localIds) : [],
                serverIds.length ? fetchServerProfiles(serverIds) : [],
            ]);
            for (const t of [...local, ...server]) {
                queryClient.setQueryData(profileKeys.detail(t.profileId), t);
            }
            return missing.length;
        },
        enabled: sortedIds.length > 0,
        placeholderData: keepPreviousData,
    });
};
