use rusqlite::Row;
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use zelefy_common::{CursorPage, double_option};

use crate::models::{files::ImageSelection, tracks::TrackFilesWithPath, utils::TimestampMs};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Track {
    pub track_id: i64,
    pub local_uuid: Uuid,
    pub title: String,
    pub metadata_artist: Option<String>,

    pub duration_ms: i64,
    pub genre: Option<String>,
    pub bpm: Option<i64>,
    pub key_signature: Option<String>,
    pub description: Option<String>,

    pub created_at: TimestampMs,
}

impl Track {
    pub fn from_row(row: &Row<'_>) -> rusqlite::Result<Self> {
        Ok(Self {
            track_id: row.get("track_id")?,
            local_uuid: row.get("local_uuid")?,
            title: row.get("title")?,
            metadata_artist: row.get("metadata_artist")?,
            duration_ms: row.get("duration_ms")?,
            genre: row.get("genre")?,
            bpm: row.get("bpm")?,
            key_signature: row.get("key_signature")?,
            description: row.get("description")?,
            created_at: row.get("created_at")?,
        })
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalTrackResponse {
    #[serde(flatten)]
    pub track: Track,
    #[serde(flatten)]
    pub track_files: TrackFilesWithPath,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalTrackIdResponse {
    pub track_id: i64,
    #[serde(flatten)]
    pub track_files: TrackFilesWithPath,
}

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalTrackCursor {
    pub track_id: i64,
}

pub type LocalTracksPage = CursorPage<LocalTrackIdResponse, LocalTrackCursor>;
pub type LocalTrackIdsPage = CursorPage<i64, LocalTrackCursor>;

#[derive(Debug, Default)]
pub struct NewTrack {
    pub title: String,
    pub local_uuid: Uuid,
    pub metadata_artist: Option<String>,

    pub duration_ms: i64,
    pub genre: Option<String>,
    pub bpm: Option<i64>,
    pub key_signature: Option<String>,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTrack {
    pub title: Option<String>,
    #[serde(default, with = "double_option")]
    pub metadata_artist: Option<Option<String>>,

    #[serde(default, with = "double_option")]
    pub genre: Option<Option<String>>,
    #[serde(default, with = "double_option")]
    pub bpm: Option<Option<i64>>,
    #[serde(default, with = "double_option")]
    pub key_signature: Option<Option<String>>,
    #[serde(default, with = "double_option")]
    pub description: Option<Option<String>>,
}

impl UpdateTrack {
    pub fn is_empty(&self) -> bool {
        self.title.is_none()
            && self.metadata_artist.is_none()
            && self.genre.is_none()
            && self.bpm.is_none()
            && self.key_signature.is_none()
            && self.description.is_none()
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTrackRequest {
    #[serde(flatten)]
    pub update_track: UpdateTrack,
    #[serde(default, with = "double_option")]
    pub new_cover: Option<Option<ImageSelection>>,
}
