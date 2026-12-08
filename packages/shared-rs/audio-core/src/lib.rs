pub mod decoder;
pub mod encoder;
pub mod errors;
pub mod format;
pub mod metadata;
pub mod processor;

pub const AUDIO_EXTENSIONS: &[&str] = &["mp3", "flac", "wav", "ogg", "opus", "m4a", "aac"];
