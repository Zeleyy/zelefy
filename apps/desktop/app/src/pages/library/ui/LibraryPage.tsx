import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Icon, PlaylistList } from "@zelefy/ui";
import { PlaylistCardWithTrack, useLocalPlaylistsWithFirstTrackId } from "@/features/playlist";

export const LibraryPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: localPlaylists } = useLocalPlaylistsWithFirstTrackId();

    return (
        <>
            <h1>{t("library.title")}</h1>

            <PlaylistList
                title={t("library.local")}
                more={
                    <>
                        {t("library.see_all")}
                        <Icon name="common-chevron-right" size={14} />
                    </>
                }
                layout="row"
                onMoreClick={() => void navigate("collection/local")}
            >
                {localPlaylists?.map((playlist) => (
                    <PlaylistCardWithTrack key={playlist.playlistId} playlist={playlist} />
                ))}
            </PlaylistList>
        </>
    );
};
