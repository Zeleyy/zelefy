use desktop_core::{
    audio::{engine::PlayerEvent, state::AudioState},
    db::{init_db, DbState},
    jobs,
    servers::state::AppServers,
};
use tauri::{Emitter, Manager};

pub mod cache;
pub mod commands;

use crate::{cache::AppCache, commands::libraries::refresh_asset_scope};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_clipboard::init())
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_root = app
                .path()
                .app_data_dir()
                .expect("Failed to get app_data_dir");
            let local_root = app
                .path()
                .app_local_data_dir()
                .expect("Failed to get app_local_data_dir");
            let config_root = app
                .path()
                .app_config_dir()
                .expect("Failed to get app_config_dir");

            std::fs::create_dir_all(&data_root).expect("Failed to create app_data_dir");
            std::fs::create_dir_all(&local_root).expect("Failed to create app_local_data_dir");
            std::fs::create_dir_all(&config_root).expect("Failed to create app_config_dir");

            let cache = AppCache::init(local_root.join("cache"), config_root.join("cache.json"));
            let db_path = data_root.join("zelefy.db");
            let mut conn =
                init_db(&db_path.to_string_lossy()).expect("Failed to initialize database");
            let servers = AppServers::init(&mut conn)?;
            let db = DbState::new(conn);

            app.manage(cache);
            app.manage(servers);
            app.manage(db.clone());
            let handle = app.handle().clone();
            let jobs = jobs::spawn_worker(db.clone(), move |e| {
                let _ = handle.emit("jobs://event", e);
            });
            app.manage(jobs);

            let handle = app.handle().clone();
            app.manage(AudioState::new(move |event| match event {
                PlayerEvent::Listened { track_id } => {
                    let db = db.clone();
                    tauri::async_runtime::spawn_blocking(move || {
                        let conn = db.lock();
                        if let Err(e) = desktop_core::db::repository::play_history::create(
                            &conn,
                            &desktop_core::models::play_history::NewPlayHistory {
                                track_id,
                                profile_id: 0,
                                listened_ms: 0,
                            },
                        ) {
                            eprintln!("play history: {e}");
                        }
                    });
                }
                other => {
                    let _ = handle.emit("player://event", other);
                }
            }));

            if let Err(e) = refresh_asset_scope(app.handle()) {
                eprintln!("asset scope: {e}");
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_available_services,
            commands::get_available_endpoints,
            commands::servers::get_active_server,
            commands::servers::get_default_server_url,
            commands::servers::get_servers,
            commands::servers::switch_server,
            commands::servers::add_server,
            commands::servers::reset_server,
            commands::libraries::get_libraries,
            commands::libraries::get_libraries_stats,
            commands::libraries::add_user_library,
            commands::libraries::update_user_library,
            commands::libraries::set_primary_library,
            commands::libraries::move_library_files,
            commands::libraries::delete_user_library,
            cache::commands::get_cache_root,
            cache::commands::set_cache_root,
            cache::commands::get_default_cache_root,
            cache::commands::reset_cache_root,
            cache::commands::get_cache_limit,
            cache::commands::set_cache_limit,
            cache::commands::get_default_cache_limit,
            cache::commands::reset_cache_limit,
            commands::tracks::import_tracks,
            commands::tracks::export_local_track,
            commands::tracks::get_local_track,
            commands::tracks::get_local_tracks_by_ids,
            commands::tracks::get_local_track_ids_paged,
            commands::tracks::get_local_tracks_paged,
            commands::tracks::update_local_track,
            commands::tracks::delete_local_track,
            commands::tracks::get_history,
            commands::tracks::clear_local_play_history,
            commands::audio::player_load_local,
            commands::audio::player_play,
            commands::audio::player_pause,
            commands::audio::player_seek,
            commands::audio::player_set_volume,
            commands::audio::player_unload,
            commands::audio::audio_list_devices,
            commands::audio::audio_switch_device,
            commands::jobs::get_jobs_page,
            commands::jobs::get_active_jobs,
            commands::playlists::get_local_playlist,
            commands::playlists::get_local_playlists_paged,
            commands::playlists::get_local_playlist_tracks_paged,
            commands::playlists::get_local_playlist_track_ids,
            commands::playlists::get_local_playlists_with_first_track,
            commands::playlists::create_local_playlist,
            commands::playlists::update_local_playlist,
            commands::playlists::delete_local_playlist,
            commands::playlists::add_local_playlist_track_end,
            commands::playlists::remove_local_playlist_track,
            commands::playlists::replace_local_playlist_track,
            commands::playlists::get_local_playlist_stats,
            commands::profiles::get_local_profile_by_id,
            commands::profiles::get_local_profiles_by_ids,
            commands::profiles::update_local_profile,
            commands::profiles::get_local_profile_links,
            commands::profiles::update_local_profile_links,
            commands::profiles::get_local_profile_stats,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
