use bytes::Bytes;

#[cfg(feature = "webp")]
use webp::{Encoder, WebPConfig};

#[cfg(feature = "webp")]
use crate::{ImageError, ImageResult, decoder::DecodedImage};

pub struct EncodeOptions {
    pub quality: f32,
    pub method: u8,
}

impl Default for EncodeOptions {
    fn default() -> Self {
        Self {
            quality: 75.0,
            method: 4,
        }
    }
}

#[cfg(feature = "webp")]
pub fn encode_webp(img: &DecodedImage, opts: &EncodeOptions) -> ImageResult<Bytes> {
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
