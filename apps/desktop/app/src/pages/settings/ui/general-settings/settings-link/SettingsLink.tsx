import styles from "./SettingsLink.module.scss";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Flex, Icon } from "@zelefy/ui";
import { useActivationKey } from "@/shared/lib/hooks";

interface Link {
    url: string;
    title: string;
    description: string;
}

interface SettingsLinkProps {
    link: Link;
}

export const SettingsLink = ({ link }: SettingsLinkProps) => {
    const activate = () => void openUrl(link.url);
    const onKeyDown = useActivationKey(activate);

    return (
        <Flex
            key={link.url}
            align="center"
            justify="space-between"
            gap="sm"
            className={styles.link}
            onClick={() => void openUrl(link.url)}
            tabIndex={0}
            onKeyDown={onKeyDown}
            data-focusable
        >
            <Flex gap="sm" align="center">
                <div className={styles.link__icon}>
                    <Icon name="common-external-link" size={20} />
                </div>

                <Flex direction="column" gap="xs" className={styles.link__meta}>
                    <span className={styles.link__title}>{link.title}</span>
                    <span className={styles.link__desc}>{link.description}</span>
                </Flex>
            </Flex>

            <Icon name="common-external-link" size={18} />
        </Flex>
    );
};
