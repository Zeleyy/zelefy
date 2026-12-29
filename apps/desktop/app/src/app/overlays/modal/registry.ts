import { lazy, type ComponentType } from "react";
import type { ModalComponentProps, ModalName } from "@/shared/lib/stores";

type Registry = { [K in ModalName]: ComponentType<ModalComponentProps<K>> };

export const modalRegistry: Registry = {
    addToPlaylist: lazy(() => import("@/features/playlist/ui/add-to-playlist-modal")),
    editTrack: lazy(() => import("@/features/player/ui/EditTrackModal")),
    editPlaylist: lazy(() => import("@/features/playlist/ui/edit-playlist-modal")),
    importTracks: lazy(() => import("@/features/storage/ui/import-tracks-modal")),
    moveLibraryFiles: lazy(() => import("@/features/storage/ui/move-library-files-modal")),
    addServer: lazy(() => import("@/entities/server/ui/AddServerModal")),
    editProfile: lazy(() => import("@/features/profile/ui/edit-profile-modal")),
    cropImage: lazy(() => import("@/shared/ui/image-crop")),
};
