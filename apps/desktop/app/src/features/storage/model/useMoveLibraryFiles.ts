import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { queryClient } from "@/shared/api";
import { libraryKeys } from "@/entities/library";
import { trackKeys } from "@/entities/track";
import { profileKeys } from "@/entities/profile";
import { playlistKeys } from "@/entities/playlist";

export const useMoveLibraryFiles = () => {
    return useMutation({
        mutationFn: ({
            fromLibraryId,
            toLibraryId,
        }: {
            fromLibraryId: number;
            toLibraryId: number;
        }) => invoke("move_library_files", { fromLibraryId, toLibraryId }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: libraryKeys.all });
            queryClient.removeQueries({ queryKey: trackKeys.details() });
            await queryClient.invalidateQueries({ queryKey: trackKeys.batchs() });
            queryClient.removeQueries({ queryKey: profileKeys.details() });
            await queryClient.invalidateQueries({ queryKey: profileKeys.batchs() });
            await queryClient.invalidateQueries({ queryKey: playlistKeys.all });
        },
    });
};
