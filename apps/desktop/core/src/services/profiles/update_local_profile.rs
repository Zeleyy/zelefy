use rusqlite::Connection;
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;

use crate::{
    constants::IMAGE_EXTENSIONS,
    db::repository,
    models::{
        files::{FileType, NewFile},
        libraries::Library,
        profiles::{Profile, UpdateProfile, UpdateProfileRequest},
    },
    services::errors::CoreError,
    storage::dirs::{image_rel_path, to_db_path},
    utils::files::{Written, copy_file},
};

struct CopiedImage {
    abs: PathBuf,
    rel: PathBuf,
    size: i64,
    library_id: i64,
}

enum ImageOp {
    Keep,
    Remove,
    Set(CopiedImage),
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

    let needs_library = matches!(req.new_avatar_path, Some(Some(_)))
        || matches!(req.new_banner_path, Some(Some(_)));
    let library = if needs_library {
        Some(resolve_library(conn, library_id)?)
    } else {
        None
    };

    let mut written = Written::default();
    let avatar = stage_image(&req.new_avatar_path, library.as_ref(), &mut written)?;
    let banner = stage_image(&req.new_banner_path, library.as_ref(), &mut written)?;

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

fn resolve_library(conn: &Connection, library_id: Option<i64>) -> Result<Library, CoreError> {
    match library_id {
        Some(id) => repository::libraries::get_by_id(conn, id)?.ok_or(CoreError::NotFound(id)),
        None => repository::libraries::get_primary(conn)?
            .ok_or_else(|| CoreError::Validation("primary library not found".into())),
    }
}

fn stage_image(
    op: &Option<Option<String>>,
    library: Option<&Library>,
    written: &mut Written,
) -> Result<ImageOp, CoreError> {
    match op {
        None => Ok(ImageOp::Keep),
        Some(None) => Ok(ImageOp::Remove),
        Some(Some(src)) => {
            let library =
                library.ok_or_else(|| CoreError::Validation("library is required".into()))?;
            let img = copy_image(library, Path::new(src))?;
            written.file(img.abs.clone());
            Ok(ImageOp::Set(img))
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
        ImageOp::Set(img) => Some(Some(repository::files::create(
            tx,
            &NewFile {
                file_type: FileType::Image,
                library_id: Some(img.library_id),
                path: to_db_path(&img.rel),
                is_link: false,
                size_bytes: img.size,
                hash: None,
            },
        )?)),
    })
}

fn copy_image(library: &Library, src: &Path) -> Result<CopiedImage, CoreError> {
    let ext = src
        .extension()
        .and_then(|e| e.to_str())
        .map(str::to_lowercase)
        .filter(|e| IMAGE_EXTENSIONS.contains(&e.as_str()))
        .ok_or_else(|| CoreError::Validation(format!("unsupported image: {}", src.display())))?;

    let rel = image_rel_path(Uuid::new_v4(), &ext);
    let abs = Path::new(&library.path).join(&rel);
    let size = copy_file(src, &abs)?;

    Ok(CopiedImage {
        abs,
        rel,
        size,
        library_id: library.library_id,
    })
}
