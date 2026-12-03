import { useCallback, useState } from "react";
import { useModalStore } from "@/shared/lib/stores";
import { selectDirectory } from "@/shared/lib/utils";
import { useWaveform } from "@/features/waveform";
import {
    PlayerTrackHero,
    useCurrentTrack,
    useExportLocalTrack,
    usePlayerStore,
} from "@/features/player";
import { useAddToQueue } from "@/features/queue";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

export const HomePage = () => {
    const { t } = useTranslation();
    const isPlaying = usePlayerStore((s) => s.isPlaying);
    const togglePlay = usePlayerStore((s) => s.togglePlay);
    const addToQueue = useAddToQueue();
    const openModal = useModalStore((s) => s.openModal);
    const { mutate: exportTrack, isPending } = useExportLocalTrack();

    const track = useCurrentTrack();

    const { data } = useWaveform(track?.waveformSrc);

    const [lastTrack, setLastTrack] = useState(track);
    if (track && track !== lastTrack) setLastTrack(track);
    const displayTrack = track ?? lastTrack;

    // TODO экспорт в остальных местах и сохрание обложки в файл
    const handleSave = useCallback(async () => {
        if (!track || typeof track.trackId === "string") return;
        const outputDir = await selectDirectory();
        if (!outputDir) return;
        exportTrack(
            { trackId: track.trackId, outputDir },
            {
                onSuccess: () => {
                    toast.success(t("common.downloaded"));
                },
            },
        );
    }, [track]);

    return (
        <>
            <PlayerTrackHero
                track={displayTrack ?? undefined}
                isPlaying={isPlaying}
                isSaving={isPending}
                waveformData={data}
                onTogglePlay={togglePlay}
                onLikeClick={() => {
                    /* Логика лайка */
                }}
                onSaveClick={() => void handleSave()}
                onAddToPlaylistClick={() => {
                    if (displayTrack?.trackId) {
                        openModal("addToPlaylist", { trackId: displayTrack.trackId });
                    }
                }}
                onAddToQueueClick={() => {
                    if (displayTrack) {
                        addToQueue(displayTrack);
                    }
                }}
            />
        </>
    );
};
