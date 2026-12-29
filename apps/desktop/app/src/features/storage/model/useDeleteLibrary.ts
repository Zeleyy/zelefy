import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { queryClient } from "@/shared/api";
import { libraryKeys } from "@/entities/library";
import { playlistKeys } from "@/entities/playlist";
import { profileKeys } from "@/entities/profile";
import { trackKeys } from "@/entities/track";

export const useDeleteLibrary = () => {
    return useMutation({
        mutationFn: (libraryId: number) => invoke("delete_user_library", { libraryId }),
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
