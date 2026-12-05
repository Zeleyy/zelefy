use image::{DynamicImage, ImageReader};
use std::io::Cursor;

use crate::{ImageError, ImageResult, format::ImageFormat};

pub struct DecodedImage {
    pub width: u32,
    pub height: u32,
    pub format: ImageFormat,
    pub pixels: Vec<u8>,
}

pub fn decode(data: &[u8]) -> ImageResult<DecodedImage> {
    let format = ImageFormat::from_bytes(data)
        .ok_or_else(|| ImageError::UnsupportedFormat("unknown magic".into()))?;

    let img = ImageReader::new(Cursor::new(data))
        .with_guessed_format()
        .map_err(|e| ImageError::Decode(e.to_string()))?
        .decode()
        .map_err(|e| ImageError::Decode(e.to_string()))?;

    Ok(from_dynamic(img, format))
}

pub(crate) fn from_dynamic(img: DynamicImage, format: ImageFormat) -> DecodedImage {
    let rgba = img.to_rgba8();
    let (width, height) = (rgba.width(), rgba.height());
    DecodedImage {
        width,
        height,
        format,
        pixels: rgba.into_raw(),
    }
}

pub(crate) fn to_dynamic(img: &DecodedImage) -> ImageResult<DynamicImage> {
    let buf = image::RgbaImage::from_raw(img.width, img.height, img.pixels.clone())
        .ok_or_else(|| ImageError::Decode("invalid RGBA buffer".into()))?;
    Ok(DynamicImage::ImageRgba8(buf))
}
