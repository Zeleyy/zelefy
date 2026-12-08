use lofty::{file::FileType, probe::Probe};
use std::{fmt, path::Path};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum AudioFormat {
    Mp3,
    M4a,
    Flac,
    Wav,
    Ogg,
    Opus,
    Aac,
}

impl AudioFormat {
    pub fn detect(path: &Path) -> Option<Self> {
        if let Ok(probe) = Probe::open(path) {
            if let Ok(guessed) = probe.guess_file_type() {
                if let Some(ft) = guessed.file_type() {
                    if let Some(fmt) = Self::from_lofty(ft) {
                        return Some(fmt);
                    }
                }
            }
        }

        path.extension()
            .and_then(|e| e.to_str())
            .and_then(|s| s.parse().ok())
    }

    pub fn from_lofty(ft: FileType) -> Option<Self> {
        match ft {
            FileType::Mpeg => Some(Self::Mp3),
            FileType::Mp4 => Some(Self::M4a),
            FileType::Flac => Some(Self::Flac),
            FileType::Wav => Some(Self::Wav),
            FileType::Vorbis | FileType::Speex => Some(Self::Ogg),
            FileType::Opus => Some(Self::Opus),
            FileType::Aac => Some(Self::Aac),
            _ => None,
        }
    }

    pub fn extension(&self) -> &'static str {
        match self {
            Self::Mp3 => "mp3",
            Self::M4a => "m4a",
            Self::Flac => "flac",
            Self::Wav => "wav",
            Self::Ogg => "ogg",
            Self::Opus => "opus",
            Self::Aac => "aac",
        }
    }

    pub fn mime(&self) -> &'static str {
        match self {
            Self::Mp3 => "audio/mpeg",
            Self::M4a => "audio/mp4",
            Self::Flac => "audio/flac",
            Self::Wav => "audio/wav",
            Self::Ogg => "audio/ogg",
            Self::Opus => "audio/opus",
            Self::Aac => "audio/aac",
        }
    }
}

impl fmt::Display for AudioFormat {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.extension())
    }
}

impl std::str::FromStr for AudioFormat {
    type Err = ();

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        match s.to_ascii_lowercase().trim_start_matches('.') {
            "mp3" => Ok(Self::Mp3),
            "m4a" | "mp4" | "alac" => Ok(Self::M4a),
            "flac" => Ok(Self::Flac),
            "wav" | "wave" => Ok(Self::Wav),
            "ogg" | "oga" => Ok(Self::Ogg),
            "opus" => Ok(Self::Opus),
            "aac" => Ok(Self::Aac),
            _ => Err(()),
        }
    }
}
