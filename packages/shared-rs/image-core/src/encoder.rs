use bytes::Bytes;

#[cfg(feature = "webp")]
use webp_rust::{
    ImageBuffer, LossyEncodingConfig, encoder::encode_lossy_image_to_webp_with_config,
};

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
    let buffer = ImageBuffer {
        width: img.width as usize,
        height: img.height as usize,
        rgba: img.pixels.clone(),
    };

    let config = LossyEncodingConfig {
        quality: opts.quality,
        method: opts.method,
        ..Default::default()
    };

    let bytes = encode_lossy_image_to_webp_with_config(&buffer, &config)
        .map_err(|e| ImageError::Encode(e.to_string()))?;

    Ok(Bytes::from(bytes))
}
