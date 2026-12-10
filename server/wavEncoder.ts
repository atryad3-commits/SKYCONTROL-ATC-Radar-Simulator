/**
 * SKYCONTROL - Pure TypeScript RIFF/WAVE PCM-16 Audio Encoder & Inspector
 * Encodes Float32Array TTS waveforms into standard 16-bit signed mono PCM WAV buffers.
 */

import type { AudioQualityInfo } from '../shared/audioLibraryTypes';

export interface WavHeaderInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  dataBytes: number;
  durationSec: number;
}

export interface SpeechConditioningOptions {
  targetRms?: number;
  leadShoulderMs?: number;
  trailShoulderMs?: number;
  silenceThreshold?: number;
  fadeEdgeMs?: number;
  maxPeak?: number;
}

/**
 * Conditions raw neural TTS Float32 waveforms for crisp, broadcast-consistent aviation radio:
 * 1. Removes DC offset
 * 2. Trims leading/trailing dead air while preserving natural head/tail shoulders
 * 3. Levels conversational RMS loudness across all 15 speakers cleanly
 * 4. Applies transparent soft-knee peak ceiling (no square clipping)
 * 5. Applies smooth half-cosine edge fades to prevent Web Audio splice clicks
 */
export function conditionSpeechWaveform(
  samples: Float32Array,
  sampleRate: number = 24000,
  options: SpeechConditioningOptions = {}
): Float32Array {
  const len = samples.length;
  if (len === 0) return new Float32Array(0);

  const targetRms = options.targetRms ?? 0.16;
  const leadShoulderMs = options.leadShoulderMs ?? 14;
  const trailShoulderMs = options.trailShoulderMs ?? 22;
  const silenceThreshold = options.silenceThreshold ?? 0.006;
  const fadeEdgeMs = options.fadeEdgeMs ?? 4;
  const maxPeak = options.maxPeak ?? 0.90;

  // 1. Remove DC offset
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += samples[i];
  }
  const dcOffset = sum / len;

  const dcClean = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    dcClean[i] = samples[i] - dcOffset;
  }

  // 2. Locate speech bounds (first and last sample exceeding threshold)
  let firstActive = -1;
  let lastActive = -1;
  for (let i = 0; i < len; i++) {
    if (Math.abs(dcClean[i]) >= silenceThreshold) {
      firstActive = i;
      break;
    }
  }
  for (let i = len - 1; i >= 0; i--) {
    if (Math.abs(dcClean[i]) >= silenceThreshold) {
      lastActive = i;
      break;
    }
  }

  let startIdx = 0;
  let endIdx = len;
  if (firstActive !== -1 && lastActive !== -1 && lastActive > firstActive) {
    const leadSamples = Math.round((sampleRate * leadShoulderMs) / 1000);
    const trailSamples = Math.round((sampleRate * trailShoulderMs) / 1000);
    startIdx = Math.max(0, firstActive - leadSamples);
    endIdx = Math.min(len, lastActive + 1 + trailSamples);
  }

  const trimmedLen = Math.max(1, endIdx - startIdx);
  const out = new Float32Array(trimmedLen);

  // 3. Measure RMS over active speech window (excluding quiet pauses when possible)
  let activeSqSum = 0;
  let activeCount = 0;
  let fullSqSum = 0;
  for (let i = startIdx; i < endIdx; i++) {
    const v = dcClean[i];
    const sq = v * v;
    fullSqSum += sq;
    if (Math.abs(v) >= silenceThreshold * 1.5) {
      activeSqSum += sq;
      activeCount += 1;
    }
  }

  const rms =
    activeCount >= Math.max(32, trimmedLen * 0.08)
      ? Math.sqrt(activeSqSum / activeCount)
      : Math.sqrt(fullSqSum / trimmedLen);

  const gain = rms > 1e-4 ? Math.max(0.72, Math.min(2.25, targetRms / rms)) : 1.0;

  // 4. Apply conversational loudness gain + transparent soft-knee peak limiting
  const knee = 0.72;
  const headroom = Math.max(0.05, maxPeak - knee);
  for (let i = 0; i < trimmedLen; i++) {
    const scaled = dcClean[startIdx + i] * gain;
    const abs = Math.abs(scaled);
    if (abs <= knee) {
      out[i] = scaled;
    } else {
      const sign = scaled < 0 ? -1 : 1;
      const limited = knee + headroom * Math.tanh((abs - knee) / headroom);
      out[i] = sign * Math.min(maxPeak, limited);
    }
  }

  // 5. Half-cosine edge de-click fade-in/out
  const fadeSamples = Math.min(
    Math.floor(trimmedLen / 4),
    Math.max(1, Math.round((sampleRate * fadeEdgeMs) / 1000))
  );
  for (let i = 0; i < fadeSamples; i++) {
    const win = 0.5 * (1 - Math.cos((Math.PI * (i + 1)) / fadeSamples));
    out[i] *= win;
    out[trimmedLen - 1 - i] *= win;
  }

  return out;
}

/**
 * Encodes mono Float32 PCM waveform samples into a standard RIFF PCM-16 WAV Buffer.
 * Applies soft ceiling normalization if peak exceeds 0.96 to prevent clipping distortion.
 */
export function encodeWavPcm16(
  samples: Float32Array,
  sampleRate: number = 24000
): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const headerSize = 44;

  // Measure peak amplitude to guard against clipping
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  const scale = peak > 0.96 ? 0.96 / peak : 1.0;

  const buffer = Buffer.allocUnsafe(headerSize + dataSize);

  // RIFF chunk descriptor
  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8, 'ascii');

  // fmt sub-chunk
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16); // Subchunk1Size = 16 for PCM
  buffer.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bitsPerSample, 34);

  // data sub-chunk
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataSize, 40);

  let offset = headerSize;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] * scale));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    buffer.writeInt16LE(int16, offset);
    offset += 2;
  }

  return buffer;
}

/**
 * Inspects a RIFF/WAVE Buffer and extracts core audio metadata.
 */
export function readWavMetadata(wavBuffer: Buffer): WavHeaderInfo {
  if (
    wavBuffer.length < 44 ||
    wavBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
    wavBuffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new Error('Invalid RIFF/WAVE buffer header');
  }

  const channels = wavBuffer.readUInt16LE(22);
  const sampleRate = wavBuffer.readUInt32LE(24);
  const bitsPerSample = wavBuffer.readUInt16LE(34);
  const dataBytes = wavBuffer.readUInt32LE(40);
  const bytesPerSec = Math.max(1, sampleRate * channels * (bitsPerSample / 8));
  const durationSec = dataBytes / bytesPerSec;

  return {
    sampleRate,
    channels,
    bitsPerSample,
    dataBytes,
    durationSec,
  };
}

/**
 * Computes acoustic quality metrics directly from a 16-bit PCM WAV buffer.
 */
export function analyzeWavQuality(wavBuffer: Buffer): AudioQualityInfo {
  const info = readWavMetadata(wavBuffer);
  const dataStart = 44;
  const totalSamples = Math.min(
    Math.floor((wavBuffer.length - dataStart) / 2),
    Math.floor(info.dataBytes / 2)
  );

  let sumSq = 0;
  let peak = 0;
  let clippingCount = 0;
  let noiseFloorSumSq = 0;
  let noiseCount = 0;

  for (let i = 0; i < totalSamples; i++) {
    const sample = wavBuffer.readInt16LE(dataStart + i * 2) / 32768;
    const abs = Math.abs(sample);
    sumSq += sample * sample;
    if (abs > peak) peak = abs;
    if (abs >= 0.995) clippingCount += 1;
    if (abs < 0.015) {
      noiseFloorSumSq += sample * sample;
      noiseCount += 1;
    }
  }

  const rms = totalSamples > 0 ? Math.sqrt(sumSq / totalSamples) : 0;
  const rmsDb = rms > 1e-6 ? Number((20 * Math.log10(rms)).toFixed(1)) : -96;
  const peakDb = peak > 1e-6 ? Number((20 * Math.log10(peak)).toFixed(1)) : -96;

  const noiseRms = noiseCount > 0 ? Math.sqrt(noiseFloorSumSq / noiseCount) : 1e-4;
  const snrEstimateDb = Number(
    Math.max(12, Math.min(90, 20 * Math.log10(Math.max(rms, 1e-5) / Math.max(noiseRms, 1e-5)))).toFixed(1)
  );

  return {
    sampleRate: info.sampleRate,
    channels: info.channels,
    bitsPerSample: info.bitsPerSample,
    bitrateKbps: Math.round((info.sampleRate * info.channels * info.bitsPerSample) / 1000),
    rmsDb,
    peakDb,
    clippingDetected: clippingCount > 4,
    snrEstimateDb,
  };
}
