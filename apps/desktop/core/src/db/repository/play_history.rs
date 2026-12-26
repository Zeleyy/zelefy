use rusqlite::{Connection, params};

use crate::models::play_history::{NewPlayHistory, PlayHistory, PlayHistoryCursor};

pub fn get_by_profile_id(
    conn: &Connection,
    profile_id: i64,
    after: Option<PlayHistoryCursor>,
    limit: u32,
) -> rusqlite::Result<Vec<PlayHistory>> {
    match after {
        Some(cursor) => {
            let mut stmt = conn.prepare_cached(
                r#"
                SELECT history_id, profile_id, track_id, played_at, listened_ms
                FROM play_history
                WHERE profile_id = ?1
                  AND (played_at < ?2 OR (played_at = ?2 AND history_id < ?3))
                ORDER BY played_at DESC, history_id DESC
                LIMIT ?4
                "#,
            )?;
            stmt.query_map(
                params![profile_id, cursor.played_at, cursor.history_id, limit],
                PlayHistory::from_row,
            )?
            .collect()
        }
        None => {
            let mut stmt = conn.prepare_cached(
                r#"
                SELECT history_id, profile_id, track_id, played_at, listened_ms
                FROM play_history
                WHERE profile_id = ?1
                ORDER BY played_at DESC, history_id DESC
                LIMIT ?2
                "#,
            )?;
            stmt.query_map(params![profile_id, limit], PlayHistory::from_row)?
                .collect()
        }
    }
}

pub fn create(conn: &Connection, new: &NewPlayHistory) -> rusqlite::Result<i64> {
    conn.query_one(
        r#"
            INSERT INTO play_history (profile_id, track_id, listened_ms)
            VALUES (?1, ?2, ?3)
            RETURNING history_id
        "#,
        params![new.profile_id, new.track_id, new.listened_ms],
        |row| row.get(0),
    )
}

pub fn clear(conn: &Connection, profile_id: i64) -> rusqlite::Result<()> {
    conn.execute(
        r#"
            DELETE FROM play_history
            WHERE profile_id = ?1
        "#,
        params![profile_id],
    )?;
    Ok(())
}
