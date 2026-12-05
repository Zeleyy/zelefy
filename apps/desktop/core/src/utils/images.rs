use image_core::{
    decoder::{self, DecodedImage},
    encoder::{self, EncodeOptions},
    processor::{self, Filter},
};
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;

use crate::{
    models::{
        files::{FileType, NewFile},
        libraries::Library,
    },
    services::errors::CoreError,
    storage::dirs::{image_rel_path, to_db_path},
    utils::files::{Written, create_file_with_data},
};

#[derive(Clone, Copy, Debug)]
pub enum ImageKind {
    Cover,
    Avatar,
    Banner,
}

impl ImageKind {
    pub const fn max_size(self) -> (u32, u32) {
        match self {
            Self::Cover | Self::Avatar => (500, 500),
            Self::Banner => (1500, 500),
        }
    }
}

pub struct StoredImage {
    pub rel: PathBuf,
    pub size: i64,
    pub library_id: i64,
}

impl StoredImage {
    pub fn to_new_file(&self) -> NewFile {
        NewFile {
            file_type: FileType::Image,
            library_id: Some(self.library_id),
            path: to_db_path(&self.rel),
            is_link: false,
            size_bytes: self.size,
            hash: None,
        }
    }
}

pub fn read_image(path: &Path) -> Result<DecodedImage, CoreError> {
    let data = fs::read(path).map_err(|e| {
        CoreError::Validation(format!("failed to read image {}: {e}", path.display()))
    })?;

    decoder::decode(&data).map_err(|e| {
        CoreError::Validation(format!("failed to decode image {}: {e}", path.display()))
    })
}

pub fn store_image(
    library: &Library,
    written: &mut Written,
    kind: ImageKind,
    id: Uuid,
    img: &DecodedImage,
) -> Result<StoredImage, CoreError> {
    let (max_w, max_h) = kind.max_size();
    let opts = EncodeOptions::default();

    let data = if img.width > max_w || img.height > max_h {
        let resized = processor::resize_to_fill(img, max_w, max_h, Filter::CatmullRom)?;
        encoder::encode_webp(&resized, &opts)?
    } else {
        encoder::encode_webp(img, &opts)?
    };

    let rel = image_rel_path(id, "webp");
    let abs = Path::new(&library.path).join(&rel);

    written.file(abs.clone());
    create_file_with_data(&abs, &data)?;

    Ok(StoredImage {
        rel,
        size: data.len() as i64,
        library_id: library.library_id,
    })
}
