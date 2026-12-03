import { useMutation } from "@tanstack/react-query";
import { invoke } from "@tauri-apps/api/core";

export const useExportLocalTrack = () => {
    return useMutation({
        mutationFn: ({ trackId, outputDir }: { trackId: number; outputDir: string }) =>
            invoke<string>("export_local_track", {
                trackId,
                outputDir,
            }),
    });
};
