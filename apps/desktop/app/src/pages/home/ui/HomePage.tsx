import { useState } from "react";
import { useModalStore } from "@/shared/lib/stores";
import { useWaveform } from "@/features/waveform";
import {
    PlayerTrackHero,
    useCurrentTrack,
    useExportLocalTrackWithDialog,
    usePlayerStore,
} from "@/features/player";
import { useAddToQueue } from "@/features/queue";

export const HomePage = () => {
    const togglePlay = usePlayerStore((s) => s.togglePlay);
    const addToQueue = useAddToQueue();
    const openModal = useModalStore((s) => s.openModal);
    const { handleExport, isPending, pendingTrackId } = useExportLocalTrackWithDialog();

    const track = useCurrentTrack();

    const { data } = useWaveform(track?.waveformSrc);

    const [lastTrack, setLastTrack] = useState(track);
    if (track && track !== lastTrack) setLastTrack(track);
    const displayTrack = track ?? lastTrack;

    return (
        <>
            <PlayerTrackHero
                track={displayTrack ?? undefined}
                isSaving={isPending && track?.trackId === pendingTrackId}
                waveformData={data}
                onTogglePlay={togglePlay}
                onSaveClick={() =>
                    void handleExport(
                        typeof track?.trackId === "number" ? track.trackId : undefined,
                    )
                }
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
