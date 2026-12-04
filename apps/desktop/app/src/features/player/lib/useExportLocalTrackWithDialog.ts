import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { selectDirectory } from "@/shared/lib/utils";
import { useExportLocalTrack } from "../hooks";

export const useExportLocalTrackWithDialog = () => {
    const { t } = useTranslation();
    const mutation = useExportLocalTrack();

    const handleExport = useCallback(
        async (trackId?: number) => {
            if (trackId === undefined) return;
            const outputDir = await selectDirectory();
            if (!outputDir) return;
            mutation.mutate(
                { trackId, outputDir },
                { onSuccess: () => toast.success(t("common.downloaded")) },
            );
        },
        [mutation, t],
    );

    return {
        handleExport,
        isPending: mutation.isPending,
        pendingTrackId: mutation.isPending ? mutation.variables?.trackId : undefined,
    };
};
