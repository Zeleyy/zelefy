import { useQuery } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { playlistKeys, type PlaylistStats } from "@/entities/playlist";

export const useLocalPlaylistStats = (playlistId: number | null) => {
    return useQuery({
        queryKey: playlistKeys.stats(playlistId!),
        queryFn: () => invoke<PlaylistStats>("get_local_playlist_stats", { playlistId }),
        enabled: playlistId !== null,
    });
};
