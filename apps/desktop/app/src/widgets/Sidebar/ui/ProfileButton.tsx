import { NavLink, type NavLinkRenderProps } from "react-router";
import { Avatar, Button } from "@zelefy/ui";
import { useProfile } from "@/entities/profile";
import { useSessionStore } from "@/features/auth";

interface ProfileButtonProps {
    isMinified: boolean;
    className?: string | ((props: NavLinkRenderProps) => string | undefined);
    labelClassName?: string;
}

export const ProfileButton = ({ isMinified, className, labelClassName }: ProfileButtonProps) => {
    const profileId = useSessionStore((s) => s.profileId);
    const { data: profile } = useProfile(profileId);

    if (!profile) return null;

    return (
        <Button
            as={NavLink}
            to={`/profile/${profileId}`}
            variant="ghost"
            size="small"
            className={className}
            title={isMinified ? profile.displayName : undefined}
            aria-label={profile.displayName}
        >
            <Avatar
                src={profile.avatarSrc}
                alt={profile.displayName}
                seed={profile.permalink}
                name={profile.displayName}
                size="xs"
            />
            <span className={labelClassName}>{profile.displayName}</span>
        </Button>
    );
};
