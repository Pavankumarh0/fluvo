import "server-only";

/**
 * Minimal PCM16 WAV utilities. The browser always uploads 16 kHz mono PCM16 WAV
 * (see src/lib/audio/encode-wav.ts), which lets us split audio exactly at
 * sample boundaries — no transcoding dependencies needed on the server.
 */

export interface PcmAudio {
  sampleRate: number;
  samples: Int16Array;
  durationSec: number;
}

export class AudioFormatError extends Error {}

export function parseWav(buf: Buffer): PcmAudio {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new AudioFormatError("Not a WAV file");
  }
  let offset = 12;
  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let format = 0;
  let data: Buffer | null = null;

  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === "fmt ") {
      format = buf.readUInt16LE(start);
      channels = buf.readUInt16LE(start + 2);
      sampleRate = buf.readUInt32LE(start + 4);
      bitsPerSample = buf.readUInt16LE(start + 14);
    } else if (id === "data") {
      data = buf.subarray(start, Math.min(start + size, buf.length));
      break;
    }
    offset = start + size + (size % 2);
  }

  if (format !== 1 || bitsPerSample !== 16) throw new AudioFormatError("Only PCM16 WAV is supported");
  if (channels !== 1) throw new AudioFormatError("Only mono audio is supported");
  if (sampleRate < 8000 || sampleRate > 48000) throw new AudioFormatError("Unsupported sample rate");
  if (!data || data.length < 2) throw new AudioFormatError("WAV has no audio data");

  const aligned = Buffer.from(data.subarray(0, data.length - (data.length % 2)));
  const samples = new Int16Array(aligned.buffer, aligned.byteOffset, aligned.length / 2);
  return { sampleRate, samples, durationSec: samples.length / sampleRate };
}

export function encodeWav(samples: Int16Array, sampleRate: number): Buffer {
  const dataBytes = samples.length * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataBytes, 40);
  Buffer.from(samples.buffer, samples.byteOffset, dataBytes).copy(buf, 44);
  return buf;
}

function rms(samples: Int16Array, from: number, to: number): number {
  let sum = 0;
  const end = Math.min(to, samples.length);
  for (let i = from; i < end; i++) sum += samples[i] * samples[i];
  return end > from ? Math.sqrt(sum / (end - from)) / 32768 : 0;
}

/** Fraction of 50 ms windows that contain speech-level energy. */
export function speechRatio(audio: PcmAudio, threshold = 0.012): number {
  const win = Math.floor(audio.sampleRate * 0.05);
  let voiced = 0;
  let total = 0;
  for (let i = 0; i < audio.samples.length; i += win) {
    total++;
    if (rms(audio.samples, i, i + win) > threshold) voiced++;
  }
  return total ? voiced / total : 0;
}

/**
 * Split audio into chunks no longer than `maxSec`. Each cut is placed at the
 * quietest 200 ms window in the last third of the chunk, so words are not cut
 * in half. Nothing is dropped: chunks are contiguous and cover all samples.
 */
export function splitOnSilence(audio: PcmAudio, maxSec = 25, minSec = 15): Int16Array[] {
  const { samples, sampleRate } = audio;
  const maxLen = Math.floor(maxSec * sampleRate);
  if (samples.length <= maxLen) return [samples];

  const chunks: Int16Array[] = [];
  const win = Math.floor(sampleRate * 0.2);
  const hop = Math.floor(sampleRate * 0.05);
  let start = 0;

  while (samples.length - start > maxLen) {
    const searchFrom = start + Math.floor(minSec * sampleRate);
    const searchTo = start + maxLen - win;
    let bestAt = start + maxLen;
    let bestEnergy = Infinity;
    for (let i = searchFrom; i <= searchTo; i += hop) {
      const e = rms(samples, i, i + win);
      if (e < bestEnergy) {
        bestEnergy = e;
        bestAt = i + Math.floor(win / 2);
      }
    }
    chunks.push(samples.subarray(start, bestAt));
    start = bestAt;
  }
  chunks.push(samples.subarray(start));
  return chunks;
}
