/**
 * Converts any browser-recorded audio (webm/opus, mp4/aac, ...) into 16 kHz
 * mono PCM16 WAV. A fixed, simple format lets the server split long answers at
 * exact sample boundaries for the speech-to-text 30-second limit.
 */
export async function toWav16kMono(blob: Blob, targetRate = 16000): Promise<{ wav: Blob; durationSec: number; peak: number }> {
  const arrayBuf = await blob.arrayBuffer();
  const Ctx: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(arrayBuf);
  } finally {
    void ctx.close();
  }

  const length = Math.max(1, Math.ceil(decoded.duration * targetRate));
  const offline = new OfflineAudioContext(1, length, targetRate);
  const src = offline.createBufferSource();
  src.buffer = decoded; // multi-channel input is down-mixed to mono by the 1-channel destination
  src.connect(offline.destination);
  src.start();
  const rendered = await offline.startRendering();
  const data = rendered.getChannelData(0);

  const pcm = new Int16Array(data.length);
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const s = Math.max(-1, Math.min(1, data[i]));
    peak = Math.max(peak, Math.abs(s));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const header = new ArrayBuffer(44);
  const v = new DataView(header);
  const writeStr = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  writeStr(0, "RIFF");
  v.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, targetRate, true);
  v.setUint32(28, targetRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  writeStr(36, "data");
  v.setUint32(40, pcm.byteLength, true);

  return { wav: new Blob([header, pcm.buffer], { type: "audio/wav" }), durationSec: decoded.duration, peak };
}
