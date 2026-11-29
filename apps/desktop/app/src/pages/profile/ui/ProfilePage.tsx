import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import { writeText } from "tauri-plugin-clipboard-api";
import { toast } from "sonner";
import type { ProfileId } from "@zelefy/types";
import { ProfileHero } from "@zelefy/ui";
import { useActiveServer } from "@/entities/server";
import { useProfile, useProfileLinks, useProfileStats } from "@/entities/profile";
import { useSessionStore } from "@/features/auth";
import { useModalStore } from "@/shared/lib/stores";
import { openUrl } from "@tauri-apps/plugin-opener";

export const ProfilePage = () => {
    const { t } = useTranslation();
    const { profileId } = useLoaderData<{ profileId: ProfileId }>();
    const sessionProfileId = useSessionStore((s) => s.profileId);
    const isOwner = profileId === sessionProfileId;

    const { data: profile } = useProfile(profileId);
    const { data: links } = useProfileLinks(profileId);
    const { data: stats } = useProfileStats(profileId);

    const { data: activeServer } = useActiveServer();

    const openModal = useModalStore((s) => s.openModal);

    const copyHandler = useCallback(
        async (permalink: string) => {
            if (!activeServer) return;

            try {
                await writeText(
                    `https://${activeServer.serverUrl.replace(/^api\./, "")}/${permalink}`,
                );
            } catch (err) {
                toast.error(`Не удалось скопировать: ${String(err)}`);
            }
        },
        [activeServer],
    );

    return (
        <ProfileHero
            profile={profile}
            links={links}
            stats={stats}
            labels={{
                subscribe: t("common.subscribe"),
                subscribed: t("common.subscribed"),
                copyLink: t("common.copy_link"),
                copied: t("common.copied"),
                edit: t("common.edit"),
                stats: {
                    followers: t("profile.stat.followers"),
                    following: t("profile.stat.following"),
                    tracks: t("profile.stat.tracks"),
                },
            }}
            isOwner={isOwner}
            onCopyClick={(permalink) => void copyHandler(permalink)}
            onEditClick={(id) => openModal("editProfile", { profileId: id })}
            onLinkClick={(url) => void openUrl(url)}
        />
    );
};
