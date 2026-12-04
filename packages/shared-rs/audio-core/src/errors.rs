use symphonia::core::errors::Error as SymphoniaError;

#[derive(Debug, thiserror::Error)]
pub enum AudioError {
    #[error("Ошибка декодирования или ввода-вывода: {0}")]
    Symphonia(#[from] SymphoniaError),
    #[error("Аудиопоток не найден в файле")]
    NoAudioTrack,
    #[error("Неподдерживаемый формат аудио буфера")]
    UnsupportedBuffer,
    #[error("Не удалось прочитать метаданные")]
    Metadata,
    #[error("Ошибка метаданных: {0}")]
    MetadataWrite(String),

    #[error("Ошибка ввода-вывода: {0}")]
    Io(#[from] std::io::Error),
    #[error("Неподдерживаемое число каналов: {0}")]
    UnsupportedChannels(usize),
    #[error("Ошибка кодирования AAC: {0}")]
    Encode(String),
    #[error("Ошибка записи MP4: {0}")]
    Mux(String),
}
