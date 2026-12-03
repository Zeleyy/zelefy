import styles from "./EditProfileForm.module.scss";
import { useState } from "react";
import { useImageDraft, type ImageDraft } from "@/shared/lib/hooks";
import type {
    NewSocialLink,
    DeleteSocialLink,
    Profile,
    SocialLink,
    UpdateSocialLink,
    UpdateSocialLinksReqwest,
} from "@zelefy/types";
import type { UpdateProfileRequest } from "@/entities/profile";
import { Button, Flex, Icon, Image, Input, InputLabel } from "@zelefy/ui";
import { AvatarEditor } from "@/shared/ui";
import { useTranslation } from "react-i18next";

export interface EditProfileSubmit {
    profile: UpdateProfileRequest;
    links?: UpdateSocialLinksReqwest;
}

type LinkDraft = SocialLink & { key: string };
const toDraft = (link: SocialLink): LinkDraft => ({ ...link, key: crypto.randomUUID() });

interface EditProfileFormProps {
    id: string;
    profile: Profile;
    links: SocialLink[];
    onSubmit: (payload: EditProfileSubmit) => void;
}

type EditableField = "displayName" | "permalink" | "bio" | "location";

const fields: {
    name: EditableField;
    i18nKey: string;
    required?: boolean;
}[] = [
    { name: "displayName", i18nKey: "display_name", required: true },
    { name: "permalink", i18nKey: "permalink", required: true },
    { name: "bio", i18nKey: "bio" },
    { name: "location", i18nKey: "location" },
];

export const EditProfileForm = ({ id, profile, links, onSubmit }: EditProfileFormProps) => {
    const { t } = useTranslation();

    const avatar = useImageDraft(profile.avatarSrc, "avatar");
    const banner = useImageDraft(profile.bannerSrc, "banner");
    const [values, setValues] = useState({
        displayName: profile.displayName,
        permalink: profile.permalink,
        bio: profile.bio ?? "",
        location: profile.location ?? "",
    });

    const [displayLinks, setDisplayLinks] = useState<LinkDraft[]>(() => links.map(toDraft));

    const handleSubmit = (e: React.SubmitEvent) => {
        e.preventDefault();
        onSubmit({
            profile: buildProfileUpdate(profile, values, avatar.draft, banner.draft),
            links: buildLinksUpdate(links, displayLinks),
        });
    };

    const handleChange = (name: EditableField) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setValues((d) => ({ ...d, [name]: e.target.value }));

    const handleLinkChange =
        (key: string, name: "url" | "platform") => (e: React.ChangeEvent<HTMLInputElement>) =>
            setDisplayLinks((prev) =>
                prev.map((item) => (item.key === key ? { ...item, [name]: e.target.value } : item)),
            );

    return (
        <>
            <Flex as="form" id={id} direction="column" gap="lg" onSubmit={handleSubmit}>
                <Flex gap="lg" align="flex-start">
                    <AvatarEditor
                        image={avatar}
                        name={profile.displayName}
                        seed={profile.permalink}
                    />

                    <Flex direction="column" gap="md" fullWidth>
                        {fields.map((field) => (
                            <InputLabel
                                key={field.name}
                                label={t(`modal.edit_profile.field.${field.i18nKey}.label`)}
                                placeholder={t(
                                    `modal.edit_profile.field.${field.i18nKey}.placeholder`,
                                )}
                                value={values[field.name]}
                                onChange={handleChange(field.name)}
                                required={field.required}
                            />
                        ))}
                    </Flex>
                </Flex>

                <div className={styles.banner}>
                    <Image
                        src={banner.previewSrc ?? undefined}
                        crop={banner.cropView}
                        alt={profile.displayName}
                        className={styles.banner__image}
                        fallbackNode={<div>{t("modal.edit_profile.banner.not_selected")}</div>}
                    />

                    <Flex
                        direction="column"
                        gap="xs"
                        align="flex-end"
                        className={styles.banner__actions}
                    >
                        <Button
                            variant="accent"
                            size="small"
                            type="button"
                            onClick={() => (banner.draft ? banner.edit : banner.select)()}
                        >
                            {t("modal.edit_profile.banner.action")}
                        </Button>
                        <Button
                            variant="accent"
                            size="small"
                            type="button"
                            disabled={!banner.canToggle}
                            onClick={banner.toggle}
                        >
                            {t("modal.edit_profile.banner." + banner.action)}
                        </Button>
                    </Flex>
                </div>

                <Flex direction="column" gap="md">
                    <h3 className={styles.links__title}>{t("modal.edit_profile.links.title")}</h3>

                    {displayLinks.length > 0 && (
                        <Flex direction="column" gap="sm">
                            {displayLinks.map((link) => (
                                <Flex key={link.key} gap="xs">
                                    <div className={styles.row__icon}>
                                        <Icon name="common-link" size={14} />
                                    </div>
                                    <Input
                                        placeholder={t("modal.edit_profile.links.link.title")}
                                        value={link.platform}
                                        onChange={handleLinkChange(link.key, "platform")}
                                    />
                                    <Input
                                        placeholder={t("modal.edit_profile.links.link.url")}
                                        value={link.url}
                                        onChange={handleLinkChange(link.key, "url")}
                                    />
                                    <Button
                                        variant="secondary"
                                        type="button"
                                        onClick={() =>
                                            setDisplayLinks((prev) =>
                                                prev.filter((l) => l.key !== link.key),
                                            )
                                        }
                                    >
                                        <Icon name="action-delete" size={14} />
                                    </Button>
                                </Flex>
                            ))}
                        </Flex>
                    )}

                    <Flex>
                        <Button
                            size="small"
                            type="button"
                            onClick={() => {
                                setDisplayLinks((prev) => [
                                    ...prev,
                                    toDraft({
                                        profileId: profile.profileId,
                                        platform: "",
                                        url: "",
                                    }),
                                ]);
                            }}
                        >
                            {t("modal.edit_profile.links.action.add")}
                        </Button>
                    </Flex>
                </Flex>
            </Flex>
        </>
    );
};

const buildProfileUpdate = (
    profile: Profile,
    v: { displayName: string; permalink: string; bio: string; location: string },
    avatar: ImageDraft,
    banner: ImageDraft,
): UpdateProfileRequest => {
    const displayName = v.displayName.trim();
    const permalink = v.permalink.trim();
    const bio = v.bio.trim() || null;
    const location = v.location.trim() || null;
    const toSelection = (d: ImageDraft) => (d ? { path: d.path, crop: d.crop } : d);

    return {
        displayName: displayName !== profile.displayName ? displayName : undefined,
        permalink: permalink !== profile.permalink ? permalink : undefined,
        bio: bio !== (profile.bio ?? null) ? bio : undefined,
        location: location !== (profile.location ?? null) ? location : undefined,
        newAvatarPath: avatar === null ? null : toSelection(avatar)?.path,
        newBannerPath: banner === null ? null : toSelection(banner)?.path,
    };
};

const buildLinksUpdate = (
    original: SocialLink[],
    current: SocialLink[],
): UpdateSocialLinksReqwest | undefined => {
    const originalMap = new Map(original.map((l) => [l.platform, l.url]));

    const currentMap = new Map(
        current
            .map((l) => ({ platform: l.platform.trim(), url: l.url.trim() }))
            .filter((l) => l.platform && l.url)
            .map((l) => [l.platform, l.url] as const),
    );

    const add: NewSocialLink[] = [];
    const update: UpdateSocialLink[] = [];
    const del: DeleteSocialLink[] = [];

    for (const [platform, url] of currentMap) {
        const prevUrl = originalMap.get(platform);
        if (prevUrl === undefined) add.push({ platform, url });
        else if (prevUrl !== url) update.push({ platform, url });
    }

    for (const platform of originalMap.keys()) {
        if (!currentMap.has(platform)) del.push({ platform });
    }

    if (!add.length && !update.length && !del.length) return undefined;

    return { add, update, delete: del };
};
