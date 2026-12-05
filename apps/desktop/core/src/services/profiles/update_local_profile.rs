use image_core::decoder::DecodedImage;
use rusqlite::Connection;
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;

use crate::{
    db::repository,
    models::{
        files::ImageSelection,
        libraries::Library,
        profiles::{Profile, UpdateProfile, UpdateProfileRequest},
    },
    services::{errors::CoreError, libraries::resolve_library},
    utils::{
        files::Written,
        images::{ImageKind, StoredImage, read_image, store_image},
    },
};

enum ImageOp {
    Keep,
    Remove,
    Set(StoredImage),
}

pub fn update_local_profile(
    conn: &mut Connection,
    profile_id: i64,
    library_id: Option<i64>,
    req: UpdateProfileRequest,
) -> Result<Profile, CoreError> {
    if req.is_empty() {
        return load_profile(conn, profile_id);
    }

    let needs_library =
        matches!(req.new_avatar, Some(Some(_))) || matches!(req.new_banner, Some(Some(_)));
    let library = if needs_library {
        Some(resolve_library(conn, library_id)?)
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

    written.keep();
    for path in stale_paths {
        let _ = fs::remove_file(path);
    }

    Ok(profile)
}

fn load_profile(conn: &Connection, profile_id: i64) -> Result<Profile, CoreError> {
    repository::profiles::get_by_id(conn, profile_id)?.ok_or(CoreError::NotFound(profile_id))
}

fn stage_image(
    op: &Option<Option<ImageSelection>>,
    kind: ImageKind,
    library: Option<&Library>,
    written: &mut Written,
) -> Result<ImageOp, CoreError> {
    match op {
        None => Ok(ImageOp::Keep),
        Some(None) => Ok(ImageOp::Remove),
        Some(Some(selection)) => {
            let library =
                library.ok_or_else(|| CoreError::Validation("library is required".into()))?;

            let decoded = read_image(Path::new(&selection.path))?;
            let cropped = crop_selection(&decoded, selection)?;
            let stored = store_image(library, written, kind, Uuid::new_v4(), &cropped)?;

            Ok(ImageOp::Set(stored))
        }
    }
}

fn apply_image(
    tx: &rusqlite::Transaction<'_>,
    op: &ImageOp,
) -> Result<Option<Option<i64>>, CoreError> {
    Ok(match op {
        ImageOp::Keep => None,
        ImageOp::Remove => Some(None),
        ImageOp::Set(img) => Some(Some(repository::files::create(tx, &img.to_new_file())?)),
    })
}

fn crop_selection(
    decoded: &DecodedImage,
    selection: &ImageSelection,
) -> Result<DecodedImage, CoreError> {
    let crop = &selection.crop;

    let x = crop.x.max(0) as u32;
    let y = crop.y.max(0) as u32;

    if x >= decoded.width || y >= decoded.height {
        return Err(CoreError::Validation("crop origin outside image".into()));
    }

    let w = crop.width.min(decoded.width - x);
    let h = crop.height.min(decoded.height - y);
    if w == 0 || h == 0 {
        return Err(CoreError::Validation("crop area is empty".into()));
    }

    image_core::processor::crop(decoded, x, y, w, h)
        .map_err(|e| CoreError::Validation(format!("failed to crop image: {e}")))
}
