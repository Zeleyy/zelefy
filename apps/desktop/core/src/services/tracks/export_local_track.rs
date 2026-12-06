use audio_core::{
    encoder::{EncoderOptions, encode_m4a_file},
    metadata::{CoverArt, WriteAudioMetadata, write_metadata},
};
use image_core::encoder::JpegEncodeOptions;
use sanitize_filename::{Options, sanitize_with_options};
use std::{
    fs,
    path::{Path, PathBuf},
};

use crate::{
    db::{DbState, repository},
    services::errors::CoreError,
    utils::images::read_image,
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

    if let Some(audio) = track_files.audio {
        let base_name = build_safe_filename(&track.title);
        let mut dst_path = output_dir.join(format!("{base_name}.m4a"));
        let mut counter = 1;
        while dst_path.exists() {
            dst_path = output_dir.join(format!("{base_name} ({counter}).m4a"));
            counter += 1;
        }

        encode_m4a_file(
            Path::new(&audio.full_path),
            &dst_path,
            EncoderOptions::default(),
        )
        .map_err(|e| CoreError::Validation(e.to_string()))?;

        let cover = if let Some(image) = &track_files.image {
            let decoded_image = read_image(Path::new(&image.full_path))?;
            let data =
                image_core::encoder::encode_jpeg(&decoded_image, &JpegEncodeOptions::default())?;

            let mime = detect_mime(&image.full_path, &data);

            Some(CoverArt {
                mime,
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

fn detect_mime(path: &str, data: &[u8]) -> Option<String> {
    if data.starts_with(b"\x89PNG\r\n\x1a\n") {
        return Some("image/png".into());
    }
    if data.starts_with(&[0xFF, 0xD8, 0xFF]) {
        return Some("image/jpeg".into());
    }
    if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
        return Some("image/gif".into());
    }
    if data.starts_with(b"RIFF") && data.len() >= 12 && &data[8..12] == b"WEBP" {
        return Some("image/webp".into());
    }
    if data.starts_with(b"BM") {
        return Some("image/bmp".into());
    }
    if data.starts_with(b"II*\0") || data.starts_with(b"MM\0*") {
        return Some("image/tiff".into());
    }
    mime_from_ext(path)
}

fn mime_from_ext(path: &str) -> Option<String> {
    let ext = std::path::Path::new(path)
        .extension()?
        .to_str()?
        .to_ascii_lowercase();
    match ext.as_str() {
        "png" => Some("image/png".into()),
        "jpg" | "jpeg" => Some("image/jpeg".into()),
        "gif" => Some("image/gif".into()),
        "webp" => Some("image/webp".into()),
        "bmp" => Some("image/bmp".into()),
        "tiff" | "tif" => Some("image/tiff".into()),
        _ => None,
    }
}
