use image_core::{
    decoder::{self, DecodedImage},
    encoder::{self, WebpEncodeOptions},
    processor::{self, Filter},
};
use rusqlite::Transaction;
use std::{
    fs,
    path::{Path, PathBuf},
};
use uuid::Uuid;
use zelefy_common::{IMAGE_AVATAR_SIZE, IMAGE_BANNER_SIZE, IMAGE_COVER_SIZE, ImageSize};

use crate::{
    db::repository,
    models::{
        files::{FileType, ImageSelection, NewFile},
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
    pub const fn max_size(self) -> ImageSize {
        match self {
            Self::Cover => IMAGE_COVER_SIZE,
            Self::Avatar => IMAGE_AVATAR_SIZE,
            Self::Banner => IMAGE_BANNER_SIZE,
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
    let ImageSize {
        width: max_w,
        height: max_h,
    } = kind.max_size();
    let opts = WebpEncodeOptions::default();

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

pub enum ImageOp {
    Keep,
    Remove,
    Set(StoredImage),
}

pub fn stage_image(
    op: &Option<Option<ImageSelection>>,
    kind: ImageKind,
    library: Option<&Library>,
    written: &mut Written,
) -> Result<ImageOp, CoreError> {
    match op {
        None => Ok(ImageOp::Keep),
        Some(None) => Ok(ImageOp::Remove),
        Some(Some(selection)) => {
            let library =
                library.ok_or_else(|| CoreError::Validation("library is required".into()))?;

            let decoded = read_image(Path::new(&selection.path))?;
            let cropped = crop_selection(&decoded, selection)?;
            let stored = store_image(library, written, kind, Uuid::new_v4(), &cropped)?;

            Ok(ImageOp::Set(stored))
        }
    }
}

pub fn apply_image(tx: &Transaction<'_>, op: &ImageOp) -> Result<Option<Option<i64>>, CoreError> {
    Ok(match op {
        ImageOp::Keep => None,
        ImageOp::Remove => Some(None),
        ImageOp::Set(img) => Some(Some(repository::files::create(tx, &img.to_new_file())?)),
    })
}

pub fn crop_selection(
    decoded: &DecodedImage,
    selection: &ImageSelection,
) -> Result<DecodedImage, CoreError> {
    let crop = &selection.crop;

    let x = crop.x.max(0) as u32;
    let y = crop.y.max(0) as u32;

    if x >= decoded.width || y >= decoded.height {
        return Err(CoreError::Validation("crop origin outside image".into()));
    }

    let w = crop.width.min(decoded.width - x);
    let h = crop.height.min(decoded.height - y);
    if w == 0 || h == 0 {
        return Err(CoreError::Validation("crop area is empty".into()));
    }

    processor::crop(decoded, x, y, w, h)
        .map_err(|e| CoreError::Validation(format!("failed to crop image: {e}")))
}
