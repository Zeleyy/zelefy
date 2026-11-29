export type ProfileId = string | number;

export interface SocialLink {
    profileId: ProfileId;
    platform: string;
    url: string;
}

export interface Profile {
    profileId: ProfileId;
    displayName: string;
    permalink: string;

    avatarSrc?: string;
    bannerSrc?: string;

    bio?: string | null;
    location?: string | null;

    createdAt?: string;
}

export interface ProfileStats {
    followersCount?: number;
    followingCount?: number;
    tracksCount?: number;
    likesCount?: number;
}

export interface NewSocialLink {
    platform: string;
    url: string;
}

export interface UpdateSocialLink {
    platform?: string;
    url?: string;
}

export interface DeleteSocialLink {
    platform: string;
}

export interface UpdateSocialLinksReqwest {
    add: NewSocialLink[];
    update: UpdateSocialLink[];
    delete: DeleteSocialLink[];
}
