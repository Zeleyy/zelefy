import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { queryClient } from "@/shared/api";
import { historyKeys } from "../api";

export const useClearHistory = () => {
    return useMutation({
        mutationFn: (profileId: number) => invoke("clear_local_play_history", { profileId }),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: historyKeys.all });
        },
    });
};
