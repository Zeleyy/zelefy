use bytes::Bytes;
use muxide::api::{AacProfile, AudioCodec, Muxer, MuxerBuilder};
use rusty_aac::{AacEncoder, AacEncoderConfig, AdtsHeader, Error as AacError, write_adts_header};
use std::{
    fs::File,
    io::{Cursor, Read, Seek, Write},
    path::Path,
};
use symphonia::core::io::MediaSource;

use crate::{decoder::decode_pcm, errors::AudioError};

pub struct EncoderOptions {
    pub bitrate_kbps: u32,
}

impl Default for EncoderOptions {
    fn default() -> Self {
        Self { bitrate_kbps: 128 }
    }
}

struct StreamingM4aMuxer<W: Write> {
    muxer: Option<Muxer<W>>,
    output: Option<W>,
    sample_rate: u32,
    channels: u16,
    frame_index: u64,
    adts_buf: Vec<u8>,
}

impl<W: Write> StreamingM4aMuxer<W> {
    fn new(output: W) -> Self {
        Self {
            muxer: None,
            output: Some(output),
            sample_rate: 0,
            channels: 0,
            frame_index: 0,
            adts_buf: Vec::with_capacity(2048),
        }
    }

    fn ensure_initialized(&mut self, sample_rate: u32, channels: u16) -> Result<(), AudioError> {
        if self.muxer.is_some() {
            return Ok(());
        }
        if sample_rate == 0 || channels == 0 {
            return Err(AudioError::Encode("Invalid audio parameters".into()));
        }

        let output = self
            .output
            .take()
            .ok_or_else(|| AudioError::Encode("Output already consumed".into()))?;

        let muxer = MuxerBuilder::new(output)
            .audio(AudioCodec::Aac(AacProfile::Lc), sample_rate, channels)
            .with_fast_start(true)
            .build()
            .map_err(|e| AudioError::Encode(e.to_string()))?;

        self.sample_rate = sample_rate;
        self.channels = channels;
        self.muxer = Some(muxer);
        Ok(())
    }

    fn write_aac_packet(&mut self, data: &[u8]) -> Result<(), AudioError> {
        let muxer = self
            .muxer
            .as_mut()
            .ok_or_else(|| AudioError::Encode("Muxer not initialized".into()))?;

        let frame_len = 7 + data.len();
        let header = write_adts_header(&AdtsHeader {
            object_type: 2,
            sample_rate: self.sample_rate,
            channels: self.channels,
            frame_length: frame_len,
            header_len: 7,
        });

        self.adts_buf.clear();
        self.adts_buf.extend_from_slice(&header);
        self.adts_buf.extend_from_slice(data);

        let pts_seconds = (self.frame_index * 1024) as f64 / self.sample_rate as f64;
        muxer
            .write_audio(pts_seconds, &self.adts_buf)
            .map_err(|e| AudioError::Encode(e.to_string()))?;

        self.frame_index += 1;
        Ok(())
    }

    fn finish(mut self) -> Result<(), AudioError> {
        match self.muxer.take() {
            Some(muxer) => {
                muxer
                    .finish()
                    .map_err(|e| AudioError::Encode(e.to_string()))?;
                Ok(())
            }
            None => Err(AudioError::Encode("Empty audio stream".into())),
        }
    }
}

pub fn encode_m4a<S, W>(input: S, output: W, opts: EncoderOptions) -> Result<(), AudioError>
where
    S: Read + Seek + MediaSource + Send + 'static,
    W: Write,
{
    let mut enc = AacEncoder::new(AacEncoderConfig {
        bitrate_bps: opts.bitrate_kbps * 1000,
        ..Default::default()
    });
    enc.set_streaming(true);

    let mut streamer = StreamingM4aMuxer::new(output);

    decode_pcm(input, |chunk| {
        streamer.ensure_initialized(chunk.sample_rate, chunk.channels)?;

        enc.push_pcm(chunk.samples, chunk.channels, chunk.sample_rate)
            .map_err(|e| AudioError::Encode(e.to_string()))?;

        drain(&mut enc, &mut streamer)
    })?;

    enc.finish();
    drain(&mut enc, &mut streamer)?;
    streamer.finish()
}

fn drain<W: Write>(
    enc: &mut AacEncoder,
    streamer: &mut StreamingM4aMuxer<W>,
) -> Result<(), AudioError> {
    loop {
        match enc.next_packet() {
            Ok(pkt) => streamer.write_aac_packet(&pkt.data)?,
            Err(AacError::Again) | Err(AacError::Eof) => return Ok(()),
            Err(e) => return Err(AudioError::Encode(e.to_string())),
        }
    }
}

pub fn encode_m4a_from_bytes(bytes: Bytes, opts: EncoderOptions) -> Result<Vec<u8>, AudioError> {
    let mut out = Vec::new();
    encode_m4a(Cursor::new(bytes), &mut out, opts)?;
    Ok(out)
}

pub fn encode_m4a_file(src: &Path, dst: &Path, opts: EncoderOptions) -> Result<(), AudioError> {
    let tmp = dst.with_extension("m4a.tmp");
    let result = (|| {
        let input = File::open(src)?;
        let mut w = std::io::BufWriter::new(File::create(&tmp)?);
        encode_m4a(input, &mut w, opts)?;
        w.flush()?;
        w.get_ref().sync_all()?;
        Ok::<(), AudioError>(())
    })();

    match result {
        Ok(()) => {
            std::fs::rename(&tmp, dst.with_extension("m4a"))?;
            Ok(())
        }
        Err(e) => {
            let _ = std::fs::remove_file(&tmp);
            Err(e)
        }
    }
}
