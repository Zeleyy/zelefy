import styles from "./LocalPlaylistsTab.module.scss";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Flex, Icon, Input } from "@zelefy/ui";
import { PlaylistCardWithTrack, useLocalPlaylistsWithFirstTrackId } from "@/features/playlist";

export const LocalPlaylistsTab = () => {
    const { t } = useTranslation();
    const { data: localPlaylists = [] } = useLocalPlaylistsWithFirstTrackId();
    const [search, setSearch] = useState("");

    const filteredPlaylists = useMemo(() => {
        const s = search.trim().toLowerCase();
        return localPlaylists.filter(
            (p) => p.title.toLowerCase().includes(s) || p.description?.toLowerCase().includes(s),
        );
    }, [localPlaylists, search]);

    return (
        <>
            <Flex justify="space-between" align="center">
                <h2>{t("library-collection.local.title")}</h2>

                <div>
                    <Input
                        leftIcon={<Icon name="common-search" size={17} />}
                        placeholder={t("library-collection.local.search")}
                        value={search}
                        onChange={(e) => {
                            const value = e.target.value;
                            setSearch(value);
                        }}
                    />
                </div>
            </Flex>

            <div className={styles.grid}>
                {filteredPlaylists.map((playlist) => (
                    <PlaylistCardWithTrack
                        key={playlist.playlistId}
                        playlist={playlist}
                        size="xl"
                    />
                ))}
            </div>
        </>
    );
};
