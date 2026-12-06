use rusqlite::Transaction;
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;

use crate::{
    db::{DbState, repository},
    models::{
        files::{FileType, ImageSelection, UpdateFile},
        tracks::{LocalTrackResponse, NewTrackFile, UpdateTrackRequest},
    },
    services::{errors::CoreError, tracks::load_track},
    storage::dirs::to_db_path,
    utils::{
        files::Written,
        images::{ImageKind, StoredImage, read_image, store_image},
    },
};

struct OldCover {
    file_id: i64,
    abs: PathBuf,
}

enum CoverOp {
    Keep,
    Remove(OldCover),
    Set {
        new: StoredImage,
        old: Option<OldCover>,
    },
}

impl CoverOp {
    fn into_stale_path(self) -> Option<PathBuf> {
        match self {
            Self::Remove(old) | Self::Set { old: Some(old), .. } => Some(old.abs),
            _ => None,
        }
    }
}

pub fn update_local_track(
    db: &DbState,
    track_id: i64,
    update: UpdateTrackRequest,
) -> Result<LocalTrackResponse, CoreError> {
    if update.update_track.is_empty() && update.new_cover.is_none() {
        let conn = db.lock();
        return load_track(&conn, track_id);
    }

    let mut written = Written::default();
    let cover = stage_cover(db, track_id, &update.new_cover, &mut written)?;

    let response = {
        let mut conn = db.lock();
        let tx = conn.transaction()?;

        if !update.update_track.is_empty() {
            let rows = repository::tracks::tracks::update(&tx, track_id, &update.update_track)?;
            if rows == 0 {
                return Err(CoreError::NotFound(track_id));
            }
        }

        apply_cover(&tx, track_id, &cover)?;

        let response = load_track(&tx, track_id)?;
        tx.commit()?;
        response
    };

    written.keep();

    if let Some(path) = cover.into_stale_path() {
        let _ = fs::remove_file(path);
    }

    Ok(response)
}

fn stage_cover(
    db: &DbState,
    track_id: i64,
    op: &Option<Option<ImageSelection>>,
    written: &mut Written,
) -> Result<CoverOp, CoreError> {
    let Some(op) = op else {
        return Ok(CoverOp::Keep);
    };

    let conn = db.lock();
    let files = repository::tracks::track_files::get_by_track_id_with_paths(&conn, track_id)?;

    let old = files.image.as_ref().map(|c| OldCover {
        file_id: c.track_file.file_id,
        abs: PathBuf::from(&c.full_path),
    });

    let Some(image) = op else {
        return Ok(old.map_or(CoverOp::Keep, CoverOp::Remove));
    };

    let library_id = files
        .image
        .as_ref()
        .and_then(|c| c.library_id)
        .or_else(|| files.audio.as_ref().and_then(|a| a.library_id))
        .ok_or_else(|| CoreError::Validation("cannot determine library for cover".into()))?;
    let library = repository::libraries::get_by_id(&conn, library_id)?
        .ok_or_else(|| CoreError::Validation("library not found".into()))?;
    drop(conn);

    let decoded = read_image(Path::new(&image.path))?;
    let cropped = image_core::processor::crop(
        &decoded,
        image.crop.x as u32,
        image.crop.y as u32,
        image.crop.width,
        image.crop.height,
    )?;
    let new = store_image(
        &library,
        written,
        ImageKind::Cover,
        Uuid::new_v4(),
        &cropped,
    )?;

    Ok(CoverOp::Set { new, old })
}

fn apply_cover(tx: &Transaction<'_>, track_id: i64, op: &CoverOp) -> Result<(), CoreError> {
    match op {
        CoverOp::Keep => {}
        CoverOp::Remove(old) => {
            repository::files::delete(tx, old.file_id)?;
        }
        CoverOp::Set {
            new,
            old: Some(old),
        } => {
            repository::files::update(
                tx,
                old.file_id,
                &UpdateFile {
                    path: Some(to_db_path(&new.rel)),
                    size_bytes: Some(new.size),
                    ..Default::default()
                },
            )?;
        }
        CoverOp::Set { new, old: None } => {
            let file_id = repository::files::create(tx, &new.to_new_file())?;
            repository::tracks::track_files::create(
                tx,
                &NewTrackFile {
                    track_id,
                    file_id,
                    file_type: FileType::Image,
                },
            )?;
        }
    }
    Ok(())
}
