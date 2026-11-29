use rusqlite::{Connection, OptionalExtension, params, params_from_iter};

use crate::{
    db::utils::placeholders,
    models::profiles::{Profile, ProfileStats, SocialLink},
};

macro_rules! profile_columns {
    () => {
        r#"
            p.profile_id
            , p.display_name
            , p.permalink
            , af.full_path AS avatar_path
            , bf.full_path AS banner_path
            , p.bio
            , p.location
            , p.created_at
        "#
    };
}

macro_rules! profile_from {
    () => {
        r#"
            FROM profiles p
            LEFT JOIN v_files_resolved af ON af.file_id = p.avatar_file_id
            LEFT JOIN v_files_resolved bf ON bf.file_id = p.banner_file_id
        "#
    };
}

pub fn get_by_id(conn: &Connection, profile_id: i64) -> rusqlite::Result<Option<Profile>> {
    conn.query_one(
        concat!(
            "SELECT ",
            profile_columns!(),
            " ",
            profile_from!(),
            " WHERE p.profile_id = ?1"
        ),
        params![profile_id],
        Profile::from_row,
    )
    .optional()
}

pub fn get_by_ids(conn: &Connection, profile_ids: Vec<i64>) -> rusqlite::Result<Vec<Profile>> {
    if profile_ids.is_empty() {
        return Ok(Vec::new());
    }

    let sql = format!(
        "SELECT {} {} WHERE p.profile_id IN ({})",
        profile_columns!(),
        profile_from!(),
        placeholders(profile_ids.len())
    );

    let mut stmt = conn.prepare_cached(&sql)?;
    stmt.query_map(params_from_iter(profile_ids.iter()), Profile::from_row)?
        .collect()
}

pub struct StoredFile {
    pub file_id: i64,
    pub full_path: String,
}

pub struct ProfileImageFiles {
    pub avatar: Option<StoredFile>,
    pub banner: Option<StoredFile>,
}

pub fn get_image_files(
    conn: &Connection,
    profile_id: i64,
) -> rusqlite::Result<Option<ProfileImageFiles>> {
    fn file(id: Option<i64>, path: Option<String>) -> Option<StoredFile> {
        Some(StoredFile {
            file_id: id?,
            full_path: path?,
        })
    }

    conn.prepare_cached(
        r#"
            SELECT af.file_id, af.full_path, bf.file_id, bf.full_path
            FROM profiles p
            LEFT JOIN v_files_resolved af ON af.file_id = p.avatar_file_id
            LEFT JOIN v_files_resolved bf ON bf.file_id = p.banner_file_id
            WHERE p.profile_id = ?1
        "#,
    )?
    .query_row(params![profile_id], |r| {
        Ok(ProfileImageFiles {
            avatar: file(r.get(0)?, r.get(1)?),
            banner: file(r.get(2)?, r.get(3)?),
        })
    })
    .optional()
}

pub fn get_links(conn: &Connection, profile_id: i64) -> rusqlite::Result<Vec<SocialLink>> {
    conn.prepare_cached(
        r#"
            SELECT
                profile_id
                , platform
                , url
            FROM profile_social_links
            WHERE profile_id = ?1
            ORDER BY position
        "#,
    )?
    .query_map(params![profile_id], SocialLink::from_row)?
    .collect()
}

pub fn get_stats(conn: &Connection, profile_id: i64) -> rusqlite::Result<Option<ProfileStats>> {
    conn.query_one(
        r#"
            SELECT
                followers_count
                , following_count
                , tracks_count
            FROM remote_profiles
            WHERE profile_id = ?1
        "#,
        params![profile_id],
        ProfileStats::from_row,
    )
    .optional()
}
