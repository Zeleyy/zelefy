import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";
import { trackMutationKeys } from "@/entities/track";

export const useExportLocalTrack = () => {
    return useMutation({
        mutationKey: trackMutationKeys.exports(),
        mutationFn: ({ trackId, outputDir }: { trackId: number; outputDir: string }) =>
            invoke<string>("export_local_track", {
                trackId,
                outputDir,
            }),
    });
};
