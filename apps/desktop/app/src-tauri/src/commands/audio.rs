use desktop_core::{
    audio::{devices::AudioSink, AudioState},
    db::DbState,
    services,
};
use std::{path::PathBuf, time::Duration};
use tauri::{async_runtime::spawn_blocking, AppHandle, Manager, State};

#[tauri::command]
pub async fn player_load_local(
    track_id: i64,
    autoplay: bool,
    audio: State<'_, AudioState>,
    db: State<'_, DbState>,
) -> Result<(), String> {
    let (path, duration) = {
        let conn = db.lock();
        let response = services::tracks::load_track(&conn, track_id).map_err(|e| e.to_string())?;

        let file = response
            .track_files
            .audio
            .ok_or("no audio file for track")?;

        (
            PathBuf::from(&file.full_path),
            Duration::from_millis(response.track.duration_ms as u64),
        )
    };

    if !path.is_file() {
        return Err(format!("file not found: {}", path.display()));
    }

    audio.load(track_id, duration, path, autoplay);
    Ok(())
}

#[tauri::command]
pub fn player_play(s: State<AudioState>) {
    s.play()
}
#[tauri::command]
pub fn player_pause(s: State<AudioState>) {
    s.pause()
}
#[tauri::command]
pub fn player_stop(s: State<AudioState>) {
    s.stop()
}
#[tauri::command]
pub fn player_seek(seconds: f64, s: State<AudioState>) {
    s.seek(seconds)
}
#[tauri::command]
pub fn player_set_volume(volume: f32, s: State<AudioState>) {
    s.set_volume(volume)
}
#[tauri::command]
pub fn player_unload(audio: State<'_, AudioState>) {
    audio.unload();
}

#[tauri::command]
pub async fn audio_list_devices(app: AppHandle) -> Result<Vec<AudioSink>, String> {
    spawn_blocking(move || {
        let state = app.state::<AudioState>();
        state.list_output_devices().map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn audio_switch_device(app: AppHandle, device_id: Option<String>) -> Result<(), String> {
    spawn_blocking(move || {
        let state = app.state::<AudioState>();
        state.switch_device(device_id).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
