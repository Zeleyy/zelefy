import { useIsMutating, useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { queryClient } from "@/shared/api";
import {
    playlistKeys,
    playlistMutationKeys,
    type UpdatePlaylistRequest,
} from "@/entities/playlist";

export const useUpdateLocalPlaylist = (playlistId: number) => {
    const mutationKey = playlistMutationKeys.updatePlaylist(playlistId);
    const playlistPending = useIsMutating({ mutationKey }) > 0;

    const mutation = useMutation({
        mutationKey,
        mutationFn: ({
            libraryId,
            update,
        }: {
            libraryId?: number;
            update: UpdatePlaylistRequest;
        }) => invoke<number>("update_local_playlist", { playlistId, libraryId, update }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: playlistKeys.lists() });
            await queryClient.invalidateQueries({ queryKey: playlistKeys.detail(playlistId) });
        },
    });

    return {
        ...mutation,
        playlistPending,
    };
};
