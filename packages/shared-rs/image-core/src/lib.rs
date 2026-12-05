pub mod errors;
pub mod format;

pub mod decoder;
pub mod encoder;
pub mod processor;

pub use errors::*;

pub type ImageResult<T> = Result<T, ImageError>;
