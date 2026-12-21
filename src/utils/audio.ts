/**
 * Raw 16-bit little-endian PCM encoding/decoding helpers for Gemini Live API.
 * Input: 16kHz mono PCM base64
 * Output: 24kHz mono PCM base64 with gapless scheduling
 */

export function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    const int16 = view.getInt16(i * 2, true);
    float32[i] = int16 / 0x8000;
  }
  return float32;
}

export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

/**
 * Downsamples Float32 audio from sourceSampleRate to 16000Hz if a browser ignores
 * AudioContext({ sampleRate: 16000 }).
 */
export function downsampleTo16k(
  input: Float32Array,
  sourceSampleRate: number
): Float32Array {
  const targetRate = 16000;
  if (sourceSampleRate === targetRate) return input;
  const ratio = sourceSampleRate / targetRate;
  const newLength = Math.round(input.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < newLength) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

/** Play WAV base64 from /api/tts using a single shared HTMLAudioElement */
let currentTtsAudio: HTMLAudioElement | null = null;

export function stopTtsPlayback(): void {
  if (currentTtsAudio) {
    currentTtsAudio.pause();
    currentTtsAudio.currentTime = 0;
    currentTtsAudio = null;
  }
}

export async function playTutorTts(
  text: string,
  tutorId: string = "claire",
  slow: boolean = false
): Promise<void> {
  stopTtsPlayback();
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, tutorId, slow }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: "Erreur audio" }));
    throw new Error(err.error || "Erreur lors de la lecture audio.");
  }
  const data = (await res.json()) as { audioBase64: string; mimeType?: string };
  const audio = new Audio(
    `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
  );
  currentTtsAudio = audio;
  await audio.play();
}
