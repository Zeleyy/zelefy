use image_core::{
    ImageError,
    decoder::decode,
    encoder::{WebpEncodeOptions, encode_webp},
    processor::{Filter, fit_to_target},
};

pub fn convert_to_webp(
    input: &[u8],
    target_width: u32,
    target_height: u32,
) -> Result<Vec<u8>, ImageError> {
    let img = decode(input)?;
    let fitted = fit_to_target(&img, target_width, target_height, Filter::CatmullRom)?;
    let bytes = encode_webp(&fitted, &WebpEncodeOptions::default())?;
    Ok(bytes.to_vec())
}
