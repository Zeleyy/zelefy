use lofty::{
    config::WriteOptions,
    file::{AudioFile, TaggedFileExt},
    picture::{MimeType, Picture, PictureType},
    probe::Probe,
    tag::{Accessor, Tag},
};
use std::{
    io::{BufReader, Cursor, Read, Seek},
    path::Path,
};

use crate::errors::AudioError;

#[derive(Debug, Clone, Default)]
pub struct AudioMetadata {
    pub duration_ms: i64,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub genre: Option<String>,
    pub cover: Option<CoverArt>,
}

#[derive(Debug, Clone)]
pub struct CoverArt {
    pub mime: Option<String>,
    pub data: Vec<u8>,
}

pub fn read_metadata<R: Read + Seek>(reader: R) -> Result<AudioMetadata, AudioError> {
    let file = Probe::new(BufReader::new(reader))
        .guess_file_type()
        .map_err(|_| AudioError::Metadata)?
        .read()
        .map_err(|_| AudioError::Metadata)?;

    let tag = file.primary_tag().or_else(|| file.first_tag());

    let cover = tag
        .and_then(|t| {
            t.get_picture_type(PictureType::CoverFront)
                .or_else(|| t.pictures().first())
        })
        .map(|p| CoverArt {
            mime: p.mime_type().map(|m| m.as_str().to_string()),
            data: p.data().to_vec(),
        });

    Ok(AudioMetadata {
        duration_ms: file.properties().duration().as_millis() as i64,
        title: tag.and_then(|t| t.title()).map(|s| s.into_owned()),
        artist: tag.and_then(|t| t.artist()).map(|s| s.into_owned()),
        album: tag.and_then(|t| t.album()).map(|s| s.into_owned()),
        genre: tag.and_then(|t| t.genre()).map(|s| s.into_owned()),
        cover,
    })
}

pub fn read_metadata_from_bytes(bytes: &[u8]) -> Result<AudioMetadata, AudioError> {
    read_metadata(Cursor::new(bytes))
}

pub fn cover_ext(c: &CoverArt) -> &'static str {
    match c.mime.as_deref() {
        Some("image/png") => "png",
        Some("image/webp") => "webp",
        Some("image/gif") => "gif",
        _ => "jpg",
    }
}

#[derive(Debug, Clone, Default)]
pub struct WriteAudioMetadata {
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub genre: Option<String>,
    pub cover: Option<CoverArt>,
}

pub fn write_metadata(path: impl AsRef<Path>, meta: &WriteAudioMetadata) -> Result<(), AudioError> {
    let path = path.as_ref();
    let werr = |e: &dyn std::fmt::Display| AudioError::MetadataWrite(e.to_string());

    let mut tagged_file = Probe::open(path)
        .map_err(|e| werr(&e))?
        .guess_file_type()
        .map_err(|e| werr(&e))?
        .read()
        .map_err(|e| werr(&e))?;

    if tagged_file.primary_tag().is_none() {
        let tag_type = tagged_file.primary_tag_type();
        tagged_file.insert_tag(Tag::new(tag_type));
    }
    let tag = tagged_file
        .primary_tag_mut()
        .ok_or_else(|| AudioError::MetadataWrite("no tag".into()))?;

    if let Some(v) = &meta.title {
        tag.set_title(v.clone());
    }
    if let Some(v) = &meta.artist {
        tag.set_artist(v.clone());
    }
    if let Some(v) = &meta.album {
        tag.set_album(v.clone());
    }
    if let Some(v) = &meta.genre {
        tag.set_genre(v.clone());
    }

    if let Some(cover) = &meta.cover {
        let mime = cover
            .mime
            .as_deref()
            .map(MimeType::from_str)
            .unwrap_or(MimeType::Jpeg);
        let picture = Picture::unchecked(cover.data.clone())
            .pic_type(PictureType::CoverFront)
            .mime_type(mime)
            .build();
        tag.remove_picture_type(PictureType::CoverFront);
        tag.push_picture(picture);
    }

    tagged_file
        .save_to_path(path, WriteOptions::default())
        .map_err(|e| werr(&e))?;
    Ok(())
}
