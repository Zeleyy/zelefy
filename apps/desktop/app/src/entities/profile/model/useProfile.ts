import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import type { ProfileId, Profile } from "@zelefy/types";
import { profileKeys } from "../api";

export const useProfile = (profileId?: ProfileId) =>
    useQuery<Profile>({
        queryKey: profileKeys.detail(profileId ?? ""),
        queryFn: skipToken,
        placeholderData: keepPreviousData,
    });
