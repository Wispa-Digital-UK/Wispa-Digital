/*
 * Browser-only: shrinks a video before it is uploaded, using the browser's own (usually hardware)
 * encoder through WebCodecs. Quality comes first: frames are never upscaled, the bitrate never goes
 * above the source's, and if re-encoding wouldn't make the file meaningfully smaller the original
 * is uploaded untouched. Loaded on demand by media-upload, so the encoder code only reaches the
 * browser when a video is picked.
 */
import { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality, canEncodeAudio, canEncodeVideo } from "mediabunny";
import { VIDEO_MAX_BYTES } from "@/config/options";
import { formatBytes } from "@/lib/utils";

/** 1080p: sharp on every screen the site shows video on. Larger videos are scaled down to it. */
const MAX_LONG_SIDE = 1920;
/** H.264 at 1080p30. Around here fast motion stops showing blocks; smaller frames get a share of it. */
const BITRATE_1080P = 6_000_000;
const AUDIO_BITRATE = 160_000;
/** Re-encoding a file this small saves too little to be worth the wait. */
const SKIP_BELOW_BYTES = 2 * 1024 * 1024;

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

/** `bitsPerSecond` is the whole file's rate: video and audio. */
function tooLong(bitsPerSecond: number) {
  const seconds = Math.floor((VIDEO_MAX_BYTES * 8) / bitsPerSecond);
  return new Error(`At full quality this video is too long for the library (${formatBytes(VIDEO_MAX_BYTES)} max). Trim it to under ${seconds} seconds, or use a YouTube link.`);
}

/** Returns a smaller MP4 when one can be made without visible loss, otherwise the file itself. */
export async function compressVideo(file: File, onProgress?: (fraction: number) => void): Promise<File> {
  if (file.size < SKIP_BELOW_BYTES) return file;
  const fits = file.size <= VIDEO_MAX_BYTES;
  const keepOriginal = () => {
    if (!fits) throw new Error(`This browser can't compress video, and the file is over ${formatBytes(VIDEO_MAX_BYTES)}. Try Chrome or Edge, or compress it before uploading.`);
    return file;
  };

  if (typeof VideoEncoder === "undefined") return keepOriginal();

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const track = await input.getPrimaryVideoTrack();
    const duration = await input.computeDuration();
    if (!track || !duration) return keepOriginal();

    const scale = Math.min(1, MAX_LONG_SIDE / Math.max(track.displayWidth, track.displayHeight));
    const width = even(track.displayWidth * scale);
    const height = even(track.displayHeight * scale);
    const { averagePacketRate: frameRate } = await track.computePacketStats(120);

    const target = BITRATE_1080P * Math.max((width * height) / (1920 * 1080), 0.25) * (frameRate > 40 ? 1.5 : 1);
    const sourceBitrate = (file.size * 8) / duration;
    const bitrate = Math.round(Math.min(target, sourceBitrate));
    if (!fits && (duration * (bitrate + AUDIO_BITRATE)) / 8 > VIDEO_MAX_BYTES) throw tooLong(bitrate + AUDIO_BITRATE);
    if (scale === 1 && bitrate > sourceBitrate * 0.8) return keepOriginal();

    const videoQuality = new Quality({ bitrate, bitrateMode: "variable" });
    const audioQuality = new Quality({ bitrate: AUDIO_BITRATE });
    const audio = await input.getPrimaryAudioTrack();
    const supported =
      (await canEncodeVideo("avc", { width, height, quality: videoQuality })) && (!audio || (await canEncodeAudio("aac", { quality: audioQuality })));
    if (!supported) return keepOriginal();

    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    const conversion = await Conversion.init({
      input,
      output,
      tracks: "primary",
      video: { width, height, fit: "fill", codec: "avc", quality: videoQuality, forceTranscode: true },
      audio: { codec: "aac", quality: audioQuality },
      showWarnings: false,
    });
    if (!conversion.isValid) return keepOriginal();
    if (onProgress) conversion.onProgress = onProgress;
    try {
      await conversion.execute();
    } catch (error) {
      console.warn("[media] could not compress the video, keeping the original", error);
      return keepOriginal();
    }

    const buffer = output.target.buffer;
    if (!buffer || buffer.byteLength >= file.size * 0.9) return keepOriginal();
    // Hardware encoders overshoot the bitrate on very busy footage, so the estimate above can pass and the result still not fit.
    if (buffer.byteLength > VIDEO_MAX_BYTES) throw tooLong((buffer.byteLength * 8) / duration);
    return new File([buffer], `${file.name.replace(/\.[^.]+$/, "")}.mp4`, { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}
