use crate::{
    ImageError, ImageResult,
    decoder::{DecodedImage, from_dynamic, to_dynamic},
};

#[derive(Debug, Clone, Copy)]
pub enum Filter {
    Nearest,
    Triangle,
    CatmullRom,
    Gaussian,
    Lanczos3,
}

impl Filter {
    fn to_image(self) -> image::imageops::FilterType {
        match self {
            Self::Nearest => image::imageops::FilterType::Nearest,
            Self::Triangle => image::imageops::FilterType::Triangle,
            Self::CatmullRom => image::imageops::FilterType::CatmullRom,
            Self::Gaussian => image::imageops::FilterType::Gaussian,
            Self::Lanczos3 => image::imageops::FilterType::Lanczos3,
        }
    }
}

pub fn crop_to_aspect(
    img: &DecodedImage,
    target_w: u32,
    target_h: u32,
) -> ImageResult<DecodedImage> {
    if target_w == 0 || target_h == 0 {
        return Err(ImageError::InvalidDimensions {
            width: target_w,
            height: target_h,
        });
    }

    let src_ratio = img.width as f64 / img.height as f64;
    let target_ratio = target_w as f64 / target_h as f64;

    let (crop_w, crop_h) = if src_ratio > target_ratio {
        (
            (img.height as f64 * target_ratio).round() as u32,
            img.height,
        )
    } else {
        (img.width, (img.width as f64 / target_ratio).round() as u32)
    };

    let x = (img.width - crop_w) / 2;
    let y = (img.height - crop_h) / 2;
    crop(img, x, y, crop_w, crop_h)
}

pub fn crop(img: &DecodedImage, x: u32, y: u32, w: u32, h: u32) -> ImageResult<DecodedImage> {
    if x + w > img.width || y + h > img.height {
        return Err(ImageError::InvalidDimensions {
            width: w,
            height: h,
        });
    }
    let dynamic = to_dynamic(img)?;
    let cropped = dynamic.crop_imm(x, y, w, h);
    Ok(from_dynamic(cropped, img.format))
}

pub fn resize_to_fill(
    img: &DecodedImage,
    tw: u32,
    th: u32,
    filter: Filter,
) -> ImageResult<DecodedImage> {
    if tw == 0 || th == 0 {
        return Err(ImageError::InvalidDimensions {
            width: tw,
            height: th,
        });
    }
    let dynamic = to_dynamic(img)?;
    let resized = dynamic.resize_to_fill(tw, th, filter.to_image());
    Ok(from_dynamic(resized, img.format))
}

pub fn fit_to_target(
    img: &DecodedImage,
    tw: u32,
    th: u32,
    filter: Filter,
) -> ImageResult<DecodedImage> {
    if img.width >= tw && img.height >= th {
        resize_to_fill(img, tw, th, filter)
    } else {
        crop_to_aspect(img, tw, th)
    }
}
