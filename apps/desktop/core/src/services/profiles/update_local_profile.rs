use rusqlite::Connection;
use std::{fs, path::PathBuf};

use crate::{
    db::{DbState, repository},
    models::profiles::{Profile, UpdateProfile, UpdateProfileRequest},
    services::{errors::CoreError, libraries::resolve_library},
    utils::{
        files::Written,
        images::{ImageKind, apply_image, stage_image},
    },
};

pub fn update_local_profile(
    db: &DbState,
    profile_id: i64,
    library_id: Option<i64>,
    req: UpdateProfileRequest,
) -> Result<Profile, CoreError> {
    if req.is_empty() {
        let conn = db.lock();
        return load_profile(&conn, profile_id);
    }

    let needs_library =
        matches!(req.new_avatar, Some(Some(_))) || matches!(req.new_banner, Some(Some(_)));
    let library = if needs_library {
        let conn = db.lock();
        Some(resolve_library(&conn, library_id)?)
    } else {
        None
    };

    let mut written = Written::default();
    let avatar = stage_image(
        &req.new_avatar,
        ImageKind::Avatar,
        library.as_ref(),
        &mut written,
    )?;
    let banner = stage_image(
        &req.new_banner,
        ImageKind::Banner,
        library.as_ref(),
        &mut written,
    )?;

    let (profile, stale_paths) = {
        let mut conn = db.lock();
        let tx = conn.transaction()?;

        let old = repository::profiles::get_image_files(&tx, profile_id)?
            .ok_or(CoreError::NotFound(profile_id))?;

        let avatar_file_id = apply_image(&tx, &avatar)?;
        let banner_file_id = apply_image(&tx, &banner)?;

        let found = repository::profiles::update(
            &tx,
            profile_id,
            &UpdateProfile {
                display_name: req.display_name,
                permalink: req.permalink,
                bio: req.bio,
                location: req.location,
                avatar_file_id,
                banner_file_id,
            },
        )?;
        if !found {
            return Err(CoreError::NotFound(profile_id));
        }

        let mut stale_paths: Vec<PathBuf> = Vec::new();
        for (changed, old_file) in [
            (avatar_file_id.is_some(), old.avatar),
            (banner_file_id.is_some(), old.banner),
        ] {
            if let (true, Some(f)) = (changed, old_file) {
                repository::files::delete(&tx, f.file_id)?;
                stale_paths.push(PathBuf::from(f.full_path));
            }
        }

        let profile = load_profile(&tx, profile_id)?;
        tx.commit()?;

        (profile, stale_paths)
    };

    written.keep();
    for path in stale_paths {
        let _ = fs::remove_file(path);
    }

    Ok(profile)
}

fn load_profile(conn: &Connection, profile_id: i64) -> Result<Profile, CoreError> {
    repository::profiles::get_by_id(conn, profile_id)?.ok_or(CoreError::NotFound(profile_id))
}
