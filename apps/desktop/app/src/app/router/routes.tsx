import { redirect, type RouteObject } from "react-router";
import type { ProfileId, TrackId } from "@zelefy/types";
import type { PlaylistId } from "@/entities/playlist";
import { HomePage } from "@/pages/home";
import { NotFoundPage } from "@/pages/not-found";
import { MainLayout } from "../layouts";
import { HydrateFallback } from "./hydrate-fallback";
import { SearchTracks } from "@/pages/search/ui/search-tracks";
import { SearchPlaylists } from "@/pages/search/ui/search-playlists";
import { SearchUsers } from "@/pages/search/ui/search-users";
import { useSearchTabStore } from "@/shared/lib/stores";

const lazyComponent =
    <T extends Record<string, unknown>>(factory: () => Promise<T>, name: keyof T) =>
    async () => {
        const module = await factory();
        return { Component: module[name] as React.ComponentType };
    };

export const routes: RouteObject[] = [
    {
        path: "/",
        element: <MainLayout />,
        HydrateFallback,
        children: [
            {
                index: true,
                element: <HomePage />,
            },
            {
                path: "search",
                lazy: lazyComponent(() => import("@/pages/search"), "SearchPage"),
                children: [
                    {
                        index: true,
                        loader: () => {
                            const lastTab = useSearchTabStore.getState().lastTab;
                            return redirect(lastTab);
                        },
                    },
                    { path: "tracks", element: <SearchTracks /> },
                    { path: "playlists", element: <SearchPlaylists /> },
                    { path: "users", element: <SearchUsers /> },
                ],
            },
            {
                path: "library",
                children: [
                    {
                        index: true,
                        lazy: lazyComponent(() => import("@/pages/library"), "LibraryPage"),
                    },
                    {
                        path: "collection",
                        lazy: lazyComponent(
                            () => import("@/pages/library-collection"),
                            "LibraryCollectionPage",
                        ),
                        children: [
                            { index: true, loader: () => redirect("local") },
                            {
                                path: "local",
                                lazy: lazyComponent(
                                    () => import("@/pages/library-collection"),
                                    "LocalPlaylistsTab",
                                ),
                            },
                            {
                                path: "history",
                                lazy: lazyComponent(
                                    () => import("@/pages/library-collection"),
                                    "HistoryTab",
                                ),
                            },
                        ],
                    },
                ],
            },
            {
                path: "offline",
                lazy: lazyComponent(() => import("@/pages/offline"), "OfflinePage"),
            },
            {
                path: "settings",
                lazy: lazyComponent(() => import("@/pages/settings"), "SettingsPage"),
                children: [
                    {
                        index: true,
                        loader: () => redirect("general"),
                    },
                    {
                        path: "general",
                        lazy: lazyComponent(() => import("@/pages/settings"), "GeneralSettings"),
                    },
                    {
                        path: "appearance",
                        lazy: lazyComponent(() => import("@/pages/settings"), "AppearanceSettings"),
                    },
                    {
                        path: "audio",
                        lazy: lazyComponent(() => import("@/pages/settings"), "AudioSettings"),
                    },
                    {
                        path: "network",
                        lazy: lazyComponent(() => import("@/pages/settings"), "NetworkSettings"),
                    },
                    {
                        path: "storage",
                        lazy: lazyComponent(() => import("@/pages/settings"), "StorageSettings"),
                    },
                ],
            },
            {
                path: "profile/:profileId",
                loader: ({ params }) => {
                    const raw = params.profileId;
                    if (!raw) throw new Response("Missing profile id", { status: 400 });

                    const asNumber = Number(raw);
                    const profileId: ProfileId =
                        Number.isFinite(asNumber) && String(asNumber) === raw ? asNumber : raw;

                    return { profileId };
                },
                lazy: lazyComponent(() => import("@/pages/profile"), "ProfilePage"),
            },

            {
                path: "track/:trackId",
                loader: ({ params }) => {
                    const raw = params.trackId;
                    if (!raw) throw new Response("Missing track id", { status: 400 });

                    const asNumber = Number(raw);
                    const trackId: TrackId =
                        Number.isFinite(asNumber) && String(asNumber) === raw ? asNumber : raw;

                    return { trackId };
                },
                lazy: lazyComponent(() => import("@/pages/track"), "TrackPage"),
            },
            {
                path: "playlist/:playlistId",
                loader: ({ params }) => {
                    const raw = params.playlistId;
                    if (!raw) throw new Response("Missing playlist id", { status: 400 });

                    const asNumber = Number(raw);
                    const playlistId: PlaylistId =
                        Number.isFinite(asNumber) && String(asNumber) === raw ? asNumber : raw;

                    return { playlistId };
                },
                lazy: lazyComponent(() => import("@/pages/playlist"), "PlaylistPage"),
            },

            {
                path: "*",
                element: <NotFoundPage />,
            },
        ],
    },
];
