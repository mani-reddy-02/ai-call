"use client";

export interface MicSession {
  stop: () => Promise<Blob[]>;
  cancel: () => void;
}

function normalizePcm(samples: Float32Array): Float32Array {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  if (peak < 0.004) {
    return samples;
  }
  if (peak < 0.45) {
    const gain = Math.min(8, 0.7 / peak);
    const out = new Float32Array(samples.length);
    for (let i = 0; i < samples.length; i++) {
      out[i] = Math.max(-1, Math.min(1, samples[i] * gain));
    }
    return out;
  }
  return samples;
}

function encodeWav16k(samples: Float32Array): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buf);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0, offset = 44; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 32768 : s * 32767, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

function downsampleTo16k(chunks: Float32Array[], inputSampleRate: number): Float32Array {
  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  if (totalLen === 0) return new Float32Array(0);
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }
  if (inputSampleRate === 16000) return merged;

  const ratio = inputSampleRate / 16000;
  const outLen = Math.max(1, Math.floor(totalLen / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(totalLen, Math.floor((i + 1) * ratio));
    let acc = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      acc += merged[j];
      count++;
    }
    out[i] = count > 0 ? acc / count : merged[start] ?? 0;
  }
  return out;
}

/**
 * Direct PCM WAV microphone recorder using AudioContext.
 * Avoids MediaRecorder WebM/Opus decodeAudioData failures on Windows Chromium.
 */
export async function startPcmMicRecorder(options?: {
  onElapsedSec?: (sec: number) => void;
}): Promise<MicSession> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("mic-unsupported");
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
  } catch {
    throw new Error("mic-denied");
  }

  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  if (ctx.state === "suspended") {
    await ctx.resume().catch(() => {});
  }

  const source = ctx.createMediaStreamSource(stream);
  const processor = ctx.createScriptProcessor(4096, 1, 1);
  const zeroGain = ctx.createGain();
  zeroGain.gain.value = 0;

  const pcmChunks: Float32Array[] = [];
  processor.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0);
    pcmChunks.push(new Float32Array(input));
  };

  source.connect(processor);
  processor.connect(zeroGain);
  zeroGain.connect(ctx.destination);

  const startedAt = Date.now();
  const tickId = options?.onElapsedSec
    ? window.setInterval(() => {
        options.onElapsedSec?.(Math.floor((Date.now() - startedAt) / 1000));
      }, 250)
    : undefined;

  let cleaned = false;
  const cleanup = async () => {
    if (cleaned) return;
    cleaned = true;
    if (tickId !== undefined) clearInterval(tickId);
    try {
      processor.disconnect();
      source.disconnect();
      zeroGain.disconnect();
    } catch {}
    stream.getTracks().forEach((t) => t.stop());
    await ctx.close().catch(() => {});
  };

  return {
    stop: async () => {
      const sampleRate = ctx.sampleRate || 48000;
      await cleanup();
      const downsampled = normalizePcm(downsampleTo16k(pcmChunks, sampleRate));
      if (downsampled.length < 2400) {
        throw new Error("Recording was too short — please speak for at least 1 second and click stop.");
      }
      const maxSamplesPerChunk = 400000; // 25s @ 16 kHz (Sarvam REST STT limit is 30s)
      const wavBlobs: Blob[] = [];
      for (let i = 0; i < downsampled.length; i += maxSamplesPerChunk) {
        const slice = downsampled.subarray(i, Math.min(i + maxSamplesPerChunk, downsampled.length));
        wavBlobs.push(encodeWav16k(slice));
      }
      return wavBlobs;
    },
    cancel: () => {
      void cleanup();
    },
  };
}
