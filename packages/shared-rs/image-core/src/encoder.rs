use bytes::Bytes;
use image::codecs::jpeg::JpegEncoder;

#[cfg(feature = "webp")]
use webp::{Encoder, WebPConfig};

use crate::{ImageError, ImageResult, decoder::DecodedImage};

#[cfg(feature = "webp")]
#[derive(Debug, Clone, Copy)]
pub struct WebpEncodeOptions {
    pub quality: f32,
    pub method: u8,
}

#[cfg(feature = "webp")]
impl Default for WebpEncodeOptions {
    fn default() -> Self {
        Self {
            quality: 75.0,
            method: 4,
        }
    }
}

#[cfg(feature = "webp")]
pub fn encode_webp(img: &DecodedImage, opts: &WebpEncodeOptions) -> ImageResult<Bytes> {
    let mut config =
        WebPConfig::new().map_err(|_| ImageError::Encode("failed to init WebPConfig".into()))?;
    config.quality = opts.quality;
    config.method = opts.method as i32;

    let encoder = Encoder::from_rgba(&img.pixels, img.width, img.height);
    let mem = encoder
        .encode_advanced(&config)
        .map_err(|e| ImageError::Encode(format!("{e:?}")))?;

    Ok(Bytes::copy_from_slice(&mem))
}

#[derive(Debug, Clone, Copy)]
pub struct JpegEncodeOptions {
    pub quality: u8,
}

impl Default for JpegEncodeOptions {
    fn default() -> Self {
        Self { quality: 75 }
    }
}

pub fn encode_jpeg(img: &DecodedImage, opts: &JpegEncodeOptions) -> ImageResult<Bytes> {
    let mut rgb = Vec::with_capacity((img.width * img.height * 3) as usize);
    for px in img.pixels.chunks_exact(4) {
        rgb.extend_from_slice(&px[..3]);
    }

    let mut buf = Vec::new();
    JpegEncoder::new_with_quality(&mut buf, opts.quality as u8)
        .encode(&rgb, img.width, img.height, image::ExtendedColorType::Rgb8)
        .map_err(|e| ImageError::Encode(format!("{e:?}")))?;

    Ok(Bytes::from(buf))
}
