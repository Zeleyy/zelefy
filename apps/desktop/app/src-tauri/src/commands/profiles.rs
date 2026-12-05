use desktop_core::{
    db::{repository, DbState},
    models::profiles::{
        Profile, ProfileStats, SocialLink, UpdateProfileRequest, UpdateSocialLinksReqwest,
    },
    services,
};
use tauri::{AppHandle, Manager, State};

#[tauri::command]
pub fn get_local_profile_by_id(
    db: State<'_, DbState>,
    profile_id: i64,
) -> Result<Option<Profile>, String> {
    let conn = db.lock();
    repository::profiles::get_by_id(&conn, profile_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_local_profiles_by_ids(
    db: State<'_, DbState>,
    profile_ids: Vec<i64>,
) -> Result<Vec<Profile>, String> {
    let conn = db.lock();
    repository::profiles::get_by_ids(&conn, profile_ids).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn update_local_profile(
    app: AppHandle,
    profile_id: i64,
    library_id: Option<i64>,
    update: UpdateProfileRequest,
) -> Result<Profile, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let db = app.state::<DbState>();
        let mut conn = db.lock();
        services::profiles::update_local_profile(&mut conn, profile_id, library_id, update)
    })
    .await
    .map_err(|e| e.to_string())?
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_local_profile_links(
    db: State<'_, DbState>,
    profile_id: i64,
) -> Result<Vec<SocialLink>, String> {
    let conn = db.lock();
    repository::profiles::get_links(&conn, profile_id).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_local_profile_links(
    db: State<'_, DbState>,
    profile_id: i64,
    update: UpdateSocialLinksReqwest,
) -> Result<(), String> {
    let mut conn = db.lock();
    services::profiles::update_local_social_links(&mut conn, profile_id, update)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_local_profile_stats(
    db: State<'_, DbState>,
    profile_id: i64,
) -> Result<Option<ProfileStats>, String> {
    let conn = db.lock();
    repository::profiles::get_stats(&conn, profile_id).map_err(|e| e.to_string())
}
