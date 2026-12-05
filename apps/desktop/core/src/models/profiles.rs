use rusqlite::Row;
use serde::{Deserialize, Serialize};
use zelefy_common::double_option;

use crate::models::{files::ImageSelection, utils::TimestampMs};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub profile_id: i64,
    pub display_name: String,
    pub permalink: String,

    pub avatar_path: Option<String>,
    pub banner_path: Option<String>,
    pub bio: Option<String>,
    pub location: Option<String>,
    pub created_at: TimestampMs,
}

impl Profile {
    pub fn from_row(row: &Row<'_>) -> rusqlite::Result<Self> {
        Ok(Self {
            profile_id: row.get("profile_id")?,
            display_name: row.get("display_name")?,
            permalink: row.get("permalink")?,
            avatar_path: row.get("avatar_path")?,
            banner_path: row.get("banner_path")?,
            bio: row.get("bio")?,
            location: row.get("location")?,
            created_at: row.get("created_at")?,
        })
    }
}

#[derive(Debug, Clone, Default)]
pub struct NewProfile {
    pub display_name: String,
    pub permalink: String,

    pub avatar_file_id: Option<i64>,
    pub banner_file_id: Option<i64>,
    pub bio: Option<String>,
    pub location: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct UpdateProfile {
    pub display_name: Option<String>,
    pub permalink: Option<String>,

    pub avatar_file_id: Option<Option<i64>>,
    pub banner_file_id: Option<Option<i64>>,
    pub bio: Option<Option<String>>,
    pub location: Option<Option<String>>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProfileRequest {
    pub display_name: Option<String>,
    pub permalink: Option<String>,

    #[serde(default, with = "double_option")]
    pub bio: Option<Option<String>>,
    #[serde(default, with = "double_option")]
    pub location: Option<Option<String>>,
    #[serde(default, with = "double_option")]
    pub new_avatar: Option<Option<ImageSelection>>,
    #[serde(default, with = "double_option")]
    pub new_banner: Option<Option<ImageSelection>>,
}

impl UpdateProfileRequest {
    pub fn is_empty(&self) -> bool {
        self.display_name.is_none()
            && self.permalink.is_none()
            && self.bio.is_none()
            && self.location.is_none()
            && self.new_avatar.is_none()
            && self.new_banner.is_none()
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SocialLink {
    pub profile_id: i64,
    pub platform: String,
    pub url: String,
}

impl SocialLink {
    pub fn from_row(row: &Row<'_>) -> rusqlite::Result<Self> {
        Ok(Self {
            profile_id: row.get("profile_id")?,
            platform: row.get("platform")?,
            url: row.get("url")?,
        })
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NewSocialLink {
    pub platform: String,
    pub url: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSocialLink {
    pub platform: Option<String>,
    pub url: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeleteSocialLink {
    pub platform: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateSocialLinksReqwest {
    pub add: Vec<NewSocialLink>,
    pub update: Vec<UpdateSocialLink>,
    pub delete: Vec<DeleteSocialLink>,
}

impl UpdateSocialLinksReqwest {
    pub fn is_empty(&self) -> bool {
        self.add.is_empty() && self.update.is_empty() && self.delete.is_empty()
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileStats {
    pub profile_id: i64,
    pub followers_count: i64,
    pub following_count: i64,
    pub tracks_count: i64,
}

impl ProfileStats {
    pub fn from_row(row: &Row<'_>) -> rusqlite::Result<Self> {
        Ok(Self {
            profile_id: row.get("profile_id")?,
            followers_count: row.get("followers_count")?,
            following_count: row.get("following_count")?,
            tracks_count: row.get("tracks_count")?,
        })
    }
}
