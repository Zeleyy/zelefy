import styles from "./ProfileHero.module.scss";
import { useState, type CSSProperties } from "react";
import clsx from "clsx";
import type { Profile, ProfileId, ProfileStats, SocialLink } from "@zelefy/types";
import { Button, Flex, Icon } from "../../primitives";
import { Avatar } from "../../media";

export interface ProfileHeroLabels {
    subscribe?: string;
    subscribed?: string;
    copyLink?: string;
    copied?: string;
    edit?: string;
    stats?: {
        followers?: string;
        following?: string;
        tracks?: string;
    };
}

export interface ProfileHeroProps {
    profile?: Profile;
    stats?: ProfileStats | null;
    links?: SocialLink[];
    className?: string;
    labels?: ProfileHeroLabels;

    isOwner?: boolean;
    isSubscribed?: boolean;

    onSubscribeClick?: (profileId: ProfileId) => void;
    onCopyClick?: (permalink: string) => void;
    onLinkClick?: (url: string) => void;
    onEditClick?: (profileId: ProfileId) => void;
}

export const ProfileHero = ({
    profile,
    stats,
    links,
    labels,
    isOwner = false,
    isSubscribed = false,
    onSubscribeClick,
    onCopyClick,
    onLinkClick,
    onEditClick,
}: ProfileHeroProps) => {
    const [copied, setCopied] = useState(false);

    if (!profile) return null;

    const text = {
        subscribe: labels?.subscribe ?? "Subscribe",
        subscribed: labels?.subscribed ?? "Subscribed",
        copyLink: labels?.copyLink ?? "Copy link",
        copied: labels?.copied ?? "Copied",
        edit: labels?.edit ?? "Edit",
        stats: {
            followers: labels?.stats?.followers ?? "Followers",
            following: labels?.stats?.following ?? "Followings",
            tracks: labels?.stats?.tracks ?? "Tracks",
        },
    };

    return (
        <section
            className={styles.profile}
            style={
                {
                    "--banner-url": `url(${profile.bannerSrc})`,
                } as CSSProperties
            }
        >
            <div className={styles.banner} aria-hidden="true" />

            <div className={styles.content}>
                <div
                    className={clsx(styles.topRow, { [styles["topRow--noStats"]]: stats === null })}
                >
                    <div className={styles.glowWrapper}>
                        <div
                            className={styles.glow}
                            style={{ backgroundImage: `url(${profile.avatarSrc})` }}
                        />

                        <Avatar
                            src={profile.avatarSrc}
                            alt={profile.displayName}
                            seed={profile.permalink}
                            name={profile.displayName}
                            size="xl"
                        />
                    </div>

                    <div className={styles.meta}>
                        <span className={styles.createdAt}>{profile.createdAt}</span>
                        <h1 className={styles.name}>{profile.displayName}</h1>
                        {links && (
                            <div className={styles.links}>
                                {links.map((link) => (
                                    <span
                                        key={link.platform}
                                        className={styles.link}
                                        onClick={() => onLinkClick?.(link.url)}
                                    >
                                        {link.platform}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {stats !== null && (
                        <dl className={styles.stats}>
                            <div className={styles.stat}>
                                <dt>{text.stats.followers}</dt>
                                <dd>{stats?.followersCount ?? "-"}</dd>
                            </div>
                            <div className={styles.stat}>
                                <dt>{text.stats.following}</dt>
                                <dd>{stats?.followingCount ?? "-"}</dd>
                            </div>
                            <div className={styles.stat}>
                                <dt>{text.stats.tracks}</dt>
                                <dd>{stats?.tracksCount ?? "-"}</dd>
                            </div>
                        </dl>
                    )}
                </div>

                <Flex justify="space-between">
                    <Flex gap="sm" className={styles.actions}>
                        {!isOwner && (
                            <Button onClick={() => onSubscribeClick?.(profile.profileId)}>
                                {isSubscribed ? text.subscribed : text.subscribe}
                            </Button>
                        )}
                        <Button
                            variant="secondary"
                            colorScheme={
                                copied
                                    ? {
                                          color: "var(--success)",
                                          colorHover: "var(--success)",
                                          bgColor: "var(--success-subtle-bg)",
                                          bgColorHover: "var(--success-subtle-bg)",
                                      }
                                    : undefined
                            }
                            onClick={() => {
                                setCopied(true);
                                onCopyClick?.(profile.permalink);
                                setTimeout(() => setCopied(false), 2000);
                            }}
                        >
                            <Icon name={copied ? "common-check" : "common-link"} size={16} />
                            <span>{copied ? text.copied : text.copyLink}</span>
                        </Button>
                    </Flex>

                    {isOwner && (
                        <Button
                            variant="secondary"
                            onClick={() => onEditClick?.(profile?.profileId)}
                        >
                            {text.edit}
                        </Button>
                    )}
                </Flex>
            </div>
        </section>
    );
};
