use rusqlite::{Connection, params, params_from_iter, types::Value};

use crate::{
    db::utils::push_opt_nullable,
    models::profiles::{NewProfile, NewSocialLink, UpdateProfile, UpdateSocialLink},
};

pub fn create(conn: &Connection, new: &NewProfile) -> rusqlite::Result<i64> {
    conn.query_one(
        r#"
            INSERT INTO profiles (
                display_name
                , permalink
                , avatar_file_id
                , banner_file_id
                , bio
                , location
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
            RETURNING profile_id
        "#,
        params![
            new.display_name,
            new.permalink,
            new.avatar_file_id,
            new.banner_file_id,
            new.bio,
            new.location
        ],
        |row| row.get(0),
    )
}

pub fn create_default(conn: &Connection) -> rusqlite::Result<i64> {
    conn.query_one(
        r#"
            INSERT INTO profiles (profile_id, display_name, permalink)
            VALUES (0, "Local User", "local")
            ON CONFLICT (profile_id) DO NOTHING
            RETURNING profile_id
        "#,
        [],
        |row| row.get(0),
    )
}

pub fn update(
    conn: &Connection,
    profile_id: i64,
    update: &UpdateProfile,
) -> rusqlite::Result<bool> {
    let mut set_parts: Vec<String> = Vec::new();
    let mut values: Vec<Value> = Vec::new();

    if let Some(v) = &update.display_name {
        set_parts.push("display_name = ?".to_string());
        values.push(Value::Text(v.clone()));
    }
    if let Some(v) = &update.permalink {
        set_parts.push("permalink = ?".to_string());
        values.push(Value::Text(v.clone()));
    }
    push_opt_nullable(
        &mut set_parts,
        &mut values,
        "avatar_file_id",
        update.avatar_file_id,
    );
    push_opt_nullable(
        &mut set_parts,
        &mut values,
        "banner_file_id",
        update.banner_file_id,
    );
    push_opt_nullable(&mut set_parts, &mut values, "bio", update.bio.clone());
    push_opt_nullable(
        &mut set_parts,
        &mut values,
        "location",
        update.location.clone(),
    );

    if set_parts.is_empty() {
        return conn.query_one(
            "SELECT EXISTS (SELECT 1 FROM profiles WHERE profile_id = ?1)",
            params![profile_id],
            |r| r.get(0),
        );
    }

    let sql = format!(
        "UPDATE profiles SET {} WHERE profile_id = ?",
        set_parts.join(", ")
    );
    values.push(Value::Integer(profile_id));

    Ok(conn.prepare(&sql)?.execute(params_from_iter(values))? > 0)
}

pub fn create_link(
    conn: &Connection,
    profile_id: i64,
    new: &NewSocialLink,
) -> rusqlite::Result<()> {
    conn.prepare_cached(
        r#"
            INSERT INTO profile_social_links (profile_id, platform, url, position)
            VALUES (
                ?1, ?2, ?3,
                (SELECT COALESCE(MAX(position), -1) + 1
                FROM profile_social_links WHERE profile_id = ?1)
            )
            ON CONFLICT (profile_id, platform) DO UPDATE SET url = excluded.url
        "#,
    )?
    .execute(params![profile_id, new.platform, new.url])?;
    Ok(())
}

pub fn update_link(
    conn: &Connection,
    profile_id: i64,
    update: &UpdateSocialLink,
) -> rusqlite::Result<bool> {
    let changed = conn
        .prepare_cached(
            "UPDATE profile_social_links SET url = ?3
             WHERE profile_id = ?1 AND platform = ?2",
        )?
        .execute(params![profile_id, update.platform, update.url])?;
    Ok(changed > 0)
}

pub fn delete_link(conn: &Connection, profile_id: i64, platform: &str) -> rusqlite::Result<bool> {
    let changed = conn
        .prepare_cached(
            "DELETE FROM profile_social_links
             WHERE profile_id = ?1 AND platform = ?2",
        )?
        .execute(params![profile_id, platform])?;
    Ok(changed > 0)
}
