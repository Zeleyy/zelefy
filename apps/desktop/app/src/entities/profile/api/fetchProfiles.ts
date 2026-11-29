import { invoke } from "@tauri-apps/api/core";
import type { Profile } from "@zelefy/types";
import { toProfile, type LocalProfile } from "../model/types";

export const fetchLocalProfiles = async (profileIds: number[]): Promise<Profile[]> => {
    const response = await invoke<LocalProfile[]>("get_local_profiles_by_ids", { profileIds });
    return response.map(toProfile);
};

export const fetchServerProfiles = async (profileIds: string[]): Promise<Profile[]> => {
    throw new Error(`Loading remote profiles "${profileIds.join(", ")}" is not implemented yet`);
};
