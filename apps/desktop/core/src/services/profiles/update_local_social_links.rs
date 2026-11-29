use rusqlite::Connection;

use crate::{
    db::repository, models::profiles::UpdateSocialLinksReqwest, services::errors::CoreError,
};

pub fn update_local_social_links(
    conn: &mut Connection,
    profile_id: i64,
    req: UpdateSocialLinksReqwest,
) -> Result<(), CoreError> {
    if req.is_empty() {
        return Ok(());
    }

    let tx = conn.transaction()?;

    for link in &req.delete {
        let platform = link.platform.trim();
        repository::profiles::delete_link(&tx, profile_id, platform)?;
    }

    for link in &req.update {
        let (Some(platform), Some(url)) = (link.platform.as_deref(), link.url.as_deref()) else {
            continue;
        };
        let (platform, url) = (platform.trim(), url.trim());
        if platform.is_empty() || url.is_empty() {
            continue;
        }
        repository::profiles::update_link(&tx, profile_id, link)?;
    }

    for link in &req.add {
        let (platform, url) = (link.platform.trim(), link.url.trim());
        if platform.is_empty() || url.is_empty() {
            continue;
        }
        repository::profiles::create_link(&tx, profile_id, link)?;
    }

    tx.commit()?;
    Ok(())
}
