import { useNavigate } from "react-router";
import { MediaCard, type MediaCardSize } from "@zelefy/ui";
import { queryClient } from "@/shared/api";
import { toSrc } from "@/shared/lib/utils";
import {
    localPlaylistAllTrackIdsOptions,
    type PlaylistWithFirstTrackId,
} from "@/entities/playlist";
import { selectCurrentPlaylistId, usePlayerStore, useTrack } from "@/features/player";

interface PlaylistCardWithTrackProps {
    playlist: PlaylistWithFirstTrackId;
    size?: MediaCardSize;
}

export const PlaylistCardWithTrack = ({ playlist, size }: PlaylistCardWithTrackProps) => {
    const navigate = useNavigate();

    const playTrack = usePlayerStore((s) => s.playTrack);
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    const togglePlay = usePlayerStore((s) => s.togglePlay);
    const currentPlaylistId = usePlayerStore((s) => selectCurrentPlaylistId(s));
    const isCurrentPlaylist = currentPlaylistId === playlist.playlistId;

    const { data: track } = useTrack(playlist.trackId ?? undefined);

    const handlePlay = async () => {
        const trackIds = await queryClient.query(
            localPlaylistAllTrackIdsOptions(playlist.playlistId),
        );
        if (!trackIds?.length) return;
        playTrack(trackIds[0], trackIds, playlist.playlistId);
    };

    return (
        <MediaCard
            title={playlist.title}
            coverSrc={toSrc(playlist.coverPath) ?? track?.coverSrc ?? undefined}
            isPlaying={isPlaying && isCurrentPlaylist}
            onPlayClick={() => {
                if (isCurrentPlaylist) {
                    togglePlay();
                    return;
                }
                if (!playlist.trackId) return;
                void handlePlay();
            }}
            onOpen={() => {
                void navigate(`/playlist/${playlist.playlistId}`);
            }}
            size={size}
        />
    );
};
