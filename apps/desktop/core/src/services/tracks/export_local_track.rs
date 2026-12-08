use audio_core::{
    format::AudioFormat,
    metadata::{CoverArt, WriteAudioMetadata, write_metadata},
};
use image_core::{encoder::JpegEncodeOptions, format::ImageFormat};
use sanitize_filename::{Options, sanitize_with_options};
use std::{
    fs,
    path::{Path, PathBuf},
};

use crate::{
    db::{DbState, repository},
    services::errors::CoreError,
    utils::{files::copy_file, images::read_image},
};

pub fn export_local_track(
    db: &DbState,
    track_id: i64,
    output_dir: PathBuf,
) -> Result<String, CoreError> {
    let (track, track_files) = {
        let mut conn = db.lock();
        let tx = conn.transaction()?;

        let track = repository::tracks::tracks::get_by_id(&tx, track_id)?
            .ok_or_else(|| CoreError::NotFound(track_id))?;
        let track_files =
            repository::tracks::track_files::get_by_track_id_with_paths(&tx, track_id)?;

        tx.commit()?;

        (track, track_files)
    };

    let Some(audio) = track_files.audio else {
        return Err(CoreError::Conflict("audio file not found".to_string()));
    };

    let src_path = Path::new(&audio.full_path);
    let format = AudioFormat::detect(src_path)
        .ok_or_else(|| CoreError::Validation("unsupported or unknown audio format".to_string()))?;

    let ext = format.extension();
    let base_name = build_safe_filename(&track.title);

    let mut dst_path = output_dir.join(format!("{base_name}.{ext}"));

    let mut counter = 1;
    while dst_path.exists() {
        dst_path = output_dir.join(format!("{base_name} ({counter}).{ext}"));
        counter += 1;
    }

    copy_file(src_path, &dst_path)?;

    let cover = if let Some(image) = &track_files.image {
        let decoded_image = read_image(Path::new(&image.full_path))?;
        let data = image_core::encoder::encode_jpeg(&decoded_image, &JpegEncodeOptions::default())?;

        Some(CoverArt {
            mime: Some(ImageFormat::Jpeg.mime().to_string()),
            data: data.to_vec(),
        })
    } else {
        None
    };

    if let Err(e) = write_metadata(
        &dst_path,
        &WriteAudioMetadata {
            title: Some(track.title),
            artist: track.metadata_artist,
            genre: track.genre,
            cover,
            ..Default::default()
        },
    ) {
        let _ = fs::remove_file(&dst_path);
        return Err(CoreError::Validation(e.to_string()));
    }

    return Ok(dst_path.to_string_lossy().to_string());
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
