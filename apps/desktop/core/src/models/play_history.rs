use rusqlite::Row;
use serde::{Deserialize, Serialize};
use zelefy_common::CursorPage;

use crate::models::utils::TimestampMs;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayHistory {
    pub history_id: i64,
    pub profile_id: i64,
    pub track_id: i64,
    pub played_at: TimestampMs,
    pub listened_ms: i64,
}

impl PlayHistory {
    pub fn from_row(row: &Row<'_>) -> rusqlite::Result<Self> {
        Ok(Self {
            history_id: row.get("history_id")?,
            profile_id: row.get("profile_id")?,
            track_id: row.get("track_id")?,
            played_at: row.get("played_at")?,
            listened_ms: row.get("listened_ms")?,
        })
    }
}

#[derive(Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayHistoryCursor {
    pub history_id: i64,
    pub played_at: TimestampMs,
}

pub type PlayHistoryPage = CursorPage<PlayHistory, PlayHistoryCursor>;

#[derive(Debug, Clone)]
pub struct NewPlayHistory {
    pub profile_id: i64,
    pub track_id: i64,
    pub listened_ms: i64,
}
