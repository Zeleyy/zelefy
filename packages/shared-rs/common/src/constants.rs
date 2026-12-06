#[derive(Debug, Clone, Copy)]
pub struct ImageSize {
    pub width: u32,
    pub height: u32,
}

pub const IMAGE_COVER_SIZE: ImageSize = ImageSize {
    width: 1000,
    height: 1000,
};
pub const IMAGE_AVATAR_SIZE: ImageSize = ImageSize {
    width: 1000,
    height: 1000,
};
pub const IMAGE_BANNER_SIZE: ImageSize = ImageSize {
    width: 2400,
    height: 800,
};
