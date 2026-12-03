use std::path::{Path, PathBuf};

use audio_core::encoder::{EncoderOptions, encode_m4a_file};
use rusqlite::Connection;
use sanitize_filename::{Options, sanitize_with_options};

use crate::{db::repository, services::errors::CoreError};

pub fn export_local_track(
    conn: &mut Connection,
    track_id: i64,
    output_dir: PathBuf,
) -> Result<String, CoreError> {
    let tx = conn.transaction()?;

    let track = repository::tracks::tracks::get_by_id(&tx, track_id)?
        .ok_or_else(|| CoreError::NotFound(track_id))?;
    let track_files = repository::tracks::track_files::get_by_track_id_with_paths(&tx, track_id)?;

    tx.commit()?;

    if let Some(audio) = track_files.audio {
        let base_name = build_safe_filename(&track.title);

        let mut dst_path = output_dir.join(base_name.clone());

        let mut counter = 1;
        while dst_path.exists() {
            dst_path = output_dir.join(format!("{base_name} ({counter})"));
            counter += 1;
        }

        encode_m4a_file(
            &Path::new(&audio.full_path),
            &dst_path,
            EncoderOptions::default(),
        )
        .map_err(|e| CoreError::Validation(e.to_string()))?;

        return Ok(dst_path.to_string_lossy().to_string());
    } else {
        return Err(CoreError::Conflict("audio file not found".to_string()));
    }
}

fn build_safe_filename(title: &str) -> String {
    let clean = sanitize_with_options(
        title,
        Options {
            truncate: true,
            windows: true,
            replacement: "_",
        },
    );

    if clean.is_empty() {
        "track".to_string()
    } else {
        clean
    }
}
