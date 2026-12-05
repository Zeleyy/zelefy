import type { NullablePatch, Profile } from "@zelefy/types";
import { toSrc } from "@/shared/lib/utils";
import type { ImageSelection } from "@/shared/types";

export interface LocalProfile {
    profileId: number;
    displayName: string;
    permalink: string;
    avatarPath?: string | null;
    bannerPath?: string | null;
    bio?: string | null;
    location?: string | null;
    createdAt: string;
}

export const toProfile = (p: LocalProfile): Profile => ({
    profileId: p.profileId,
    displayName: p.displayName,
    permalink: p.permalink,
    avatarSrc: toSrc(p.avatarPath) ?? undefined,
    bannerSrc: toSrc(p.bannerPath) ?? undefined,
    bio: p.bio,
    location: p.location,
    createdAt: new Date(p.createdAt).toLocaleDateString("ru-RU", { timeZone: "UTC" }),
});

export interface UpdateProfileRequest {
    displayName?: string;
    permalink?: string;
    bio?: NullablePatch<string>;
    location?: NullablePatch<string>;

    newAvatar?: NullablePatch<ImageSelection>;
    newBanner?: NullablePatch<ImageSelection>;
}

interface AddedLink {
    platform: string;
    url: string;
}

interface UpdatedLink {
    platform: string;
    new_platform: string;
    url: string;
}

interface DeletedLink {
    platform: string;
}

export interface UpdateSocialLinks {
    add: AddedLink[];
    update: UpdatedLink[];
    delete: DeletedLink[];
}
