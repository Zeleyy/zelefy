use audio_core::{
    AUDIO_EXTENSIONS,
    metadata::{AudioMetadata, read_metadata},
};
use serde::Serialize;
use std::{fs::File, path::Path};
use uuid::Uuid;

use crate::{
    db::{DbState, repository},
    models::{
        files::{FileType, NewFile},
        jobs::NewJob,
        libraries::Library,
        tracks::{LocalTrackResponse, NewTrack, NewTrackFile},
    },
    services::{errors::CoreError, libraries::resolve_library, tracks::load_track},
    storage::dirs::{audio_rel_path, to_db_path},
    utils::{
        files::{Written, copy_file},
        images::{ImageKind, store_image},
    },
};

#[derive(Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum ImportOutcome {
    Imported {
        path: String,
        track: LocalTrackResponse,
    },
    Failed {
        path: String,
        error: String,
    },
}

pub fn import_tracks(
    db: &DbState,
    paths: Vec<String>,
    library_id: Option<i64>,
    progress: impl Fn(usize, usize),
) -> Result<Vec<ImportOutcome>, CoreError> {
    let library = {
        let conn = db.lock();
        resolve_library(&conn, library_id)?
    };

    let total = paths.len();
    let mut out = Vec::with_capacity(total);
    for (i, path) in paths.into_iter().enumerate() {
        out.push(match import_one(db, &library, &path) {
            Ok(track) => ImportOutcome::Imported { path, track },
            Err(e) => ImportOutcome::Failed {
                path,
                error: e.to_string(),
            },
        });
        progress(i + 1, total);
    }
    Ok(out)
}

struct TrackInfo {
    local_uuid: Uuid,
    title: String,
    duration_ms: i64,
    genre: Option<String>,
    artist: Option<String>,
    files: Vec<NewFile>,
}

fn import_one(
    db: &DbState,
    library: &Library,
    path: &str,
) -> Result<LocalTrackResponse, CoreError> {
    let src = Path::new(path);
    let ext = audio_extension(src)?;
    let local_uuid = Uuid::new_v4();
    let meta = read_file_metadata(src);
    let mut written = Written::default();
    let mut files = Vec::with_capacity(2);

    let audio_rel = audio_rel_path(local_uuid, &ext);
    let audio_dest = Path::new(&library.path).join(&audio_rel);
    written.file(audio_dest.clone());
    let size = copy_file(src, &audio_dest)?;
    files.push(NewFile {
        file_type: FileType::Audio,
        library_id: Some(library.library_id),
        path: to_db_path(&audio_rel),
        is_link: false,
        size_bytes: size,
        hash: None,
    });

    if let Some(c) = &meta.cover {
        let img = image_core::decoder::decode(&c.data)?;
        let cover = store_image(library, &mut written, ImageKind::Cover, local_uuid, &img)?;
        files.push(cover.to_new_file());
    }

    let info = TrackInfo {
        local_uuid,
        title: meta
            .title
            .filter(|t| !t.trim().is_empty())
            .unwrap_or_else(|| file_title(src)),
        duration_ms: meta.duration_ms,
        genre: meta.genre,
        artist: meta.artist,
        files,
    };

    let track = register(db, info)?;
    written.keep();
    Ok(track)
}

fn register(db: &DbState, info: TrackInfo) -> Result<LocalTrackResponse, CoreError> {
    let mut conn = db.lock();
    let tx = conn.transaction()?;

    let track_id = repository::tracks::tracks::create(
        &tx,
        &NewTrack {
            title: info.title,
            local_uuid: info.local_uuid,
            metadata_artist: info.artist,
            duration_ms: info.duration_ms,
            genre: info.genre,
            ..Default::default()
        },
    )?;

    for file in &info.files {
        let file_id = repository::files::create(&tx, file)?;

        repository::tracks::track_files::create(
            &tx,
            &NewTrackFile {
                track_id,
                file_id,
                file_type: file.file_type,
            },
        )?;
    }

    repository::jobs::create(&tx, &NewJob::waveform(track_id))?;

    let response = load_track(&tx, track_id)?;
    tx.commit()?;
    Ok(response)
}

fn audio_extension(src: &Path) -> Result<String, CoreError> {
    if !src.is_file() {
        return Err(CoreError::Validation(format!(
            "not a file: {}",
            src.display()
        )));
    }

    let ext = src
        .extension()
        .and_then(|e| e.to_str())
        .map(str::to_lowercase);

    match ext {
        Some(e) if AUDIO_EXTENSIONS.contains(&e.as_str()) => Ok(e),
        _ => Err(CoreError::Validation(format!(
            "unsupported format: {}",
            src.display()
        ))),
    }
}

fn file_title(src: &Path) -> String {
    src.file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| "Untitled".into())
}

fn read_file_metadata(path: &Path) -> AudioMetadata {
    File::open(path)
        .ok()
        .and_then(|f| read_metadata(f).ok())
        .unwrap_or_default()
}
