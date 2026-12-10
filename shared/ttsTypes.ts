/**
 * SKYCONTROL - Local Offline TTS Engine & Voice Profile Shared Contracts
 * Defines up to 15 genuinely distinct neural voice profiles (Kokoro-82M ONNX),
 * model manager telemetry, background generation queue jobs, and WAV metadata.
 */

export const MAX_VOICE_PROFILES = 15;

export type VoiceType = 'PILOT' | 'TOWER' | 'APPROACH' | 'GROUND';

export type ModelLifecycleState = 'unloaded' | 'loading' | 'ready' | 'error';

export type GenerationPriority = 'critical' | 'high' | 'normal' | 'low';

export type GenerationJobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface VoiceConfig {
  /** Native speaker embedding ID in Kokoro-82M (e.g. 'bm_george', 'af_heart') */
  kokoroVoiceId: string;
  /** Human-readable timbre trait description */
  timbreDescription: string;
  /** Published Kokoro voice training quality grade */
  qualityGrade: string;
  /** Legacy bundled sprite fallback speaker ID if offline sprite pack is used */
  legacyPackId: string;
  /** Simulated VHF radio transceiver acoustic signature */
  bandpassHz: number;
  carrierCenterHz: number;
  pttClickHz: number;
  avionicsHumHz: number;
}

export interface VoiceProfile {
  id: string;
  displayName: string;
  shortLabel: string;
  voiceType: VoiceType;
  language: string;
  accent: string;
  gender: 'M' | 'F';
  modelRef: string;
  voiceConfig: VoiceConfig;
  /** Native speech speed multiplier (0.70 - 1.40) */
  speed: number;
  /** Subtle playback pitch multiplier (0.80 - 1.20, 1.0 = native neural voice) */
  pitch: number;
  /** Prosody/DSP stability factor (0.0 - 1.0) */
  stability: number;
  /** Local pre-generated WAV sample URL */
  sampleAudioUrl: string;
  /** Spoken sentence stored in sampleAudioUrl */
  sampleText: string;
  enabled: boolean;
  updatedAt: string;
}

export interface LocalModelFileStatus {
  relativePath: string;
  exists: boolean;
  sizeBytes: number;
}

export interface LocalModelInfo {
  modelId: string;
  displayName: string;
  license: string;
  engine: 'kokoro-js (onnxruntime-node)';
  dtype: 'q8' | 'fp32' | 'fp16' | 'q4';
  device: 'cpu';
  localDirectory: string;
  sampleRate: number;
  state: ModelLifecycleState;
  verifiedOnDisk: boolean;
  totalDiskBytes: number;
  availableVoicesCount: number;
  loadDurationMs: number | null;
  lastError: string | null;
  files: LocalModelFileStatus[];
}

export interface AudioMetadataEntry {
  cacheKey: string;
  textHash: string;
  rawText: string;
  normalizedText: string;
  voiceId: string;
  voiceType: VoiceType;
  kokoroVoiceId: string;
  modelRef: string;
  speed: number;
  pitch: number;
  stability: number;
  wavFileName: string;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  durationSec: number;
  sizeBytes: number;
  generationMs: number;
  createdAt: string;
  lastAccessedAt: string;
  hitCount: number;
  source: 'kokoro-local' | 'sample';
}

export interface AudioGenerationJob {
  jobId: string;
  cacheKey: string;
  text: string;
  normalizedText: string;
  voiceId: string;
  voiceType: VoiceType;
  priority: GenerationPriority;
  status: GenerationJobStatus;
  attempts: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  error: string | null;
  metadata?: AudioMetadataEntry;
}

export interface QueueStats {
  queuedCount: number;
  processingCount: number;
  completedCount: number;
  failedCount: number;
  activeJob: AudioGenerationJob | null;
  recentJobs: AudioGenerationJob[];
}

export interface CacheStats {
  entryCount: number;
  totalSizeBytes: number;
  maxSizeBytes: number;
  hitCount: number;
  missCount: number;
}

export interface TtsEngineStatus {
  offlineOnly: true;
  workerAlive: boolean;
  workerRestarts: number;
  model: LocalModelInfo;
  queue: QueueStats;
  cache: CacheStats;
  profilesCount: number;
  enabledProfilesCount: number;
}

export interface SynthesizeRequest {
  text: string;
  voiceId?: string;
  voiceType?: VoiceType;
  priority?: GenerationPriority;
  bypassCache?: boolean;
  speedOverride?: number;
}

export interface VoiceProfileUpdatePatch {
  displayName?: string;
  shortLabel?: string;
  speed?: number;
  pitch?: number;
  stability?: number;
  enabled?: boolean;
  voiceConfig?: Partial<VoiceConfig>;
}

/**
 * Verified 15 genuinely distinct Kokoro-82M English speaker profiles (strictly Grade C..A):
 * - 10 Pilots (bm_fable, bf_emma, am_michael, af_bella, af_aoede, af_sarah, af_nova, af_nicole, af_kore, af_alloy)
 * - 3 Tower Controllers (bm_george, am_fenrir, af_heart)
 * - 1 Approach Controller (bf_isabella)
 * - 1 Ground Controller (am_puck)
 */
export const DEFAULT_VOICE_PROFILES: VoiceProfile[] = [
  // === 3 TOWER CONTROLLERS ===
  {
    id: 'tower_charon',
    displayName: 'ATC Ryan · London Tower',
    shortLabel: 'TWR: Ryan (UK · Deep)',
    voiceType: 'TOWER',
    language: 'en',
    accent: 'en-GB',
    gender: 'M',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'bm_george',
      timbreDescription: 'Authoritative warm British male baritone controller',
      qualityGrade: 'C',
      legacyPackId: 'tower_charon',
      bandpassHz: 1360,
      carrierCenterHz: 1260,
      pttClickHz: 920,
      avionicsHumHz: 110,
    },
    speed: 1.18,
    pitch: 1.0,
    stability: 0.90,
    sampleAudioUrl: '/voice-samples/tower_charon.wav',
    sampleText: 'Speedbird four five two, wind two six zero, one four knots, runway two seven left, cleared for takeoff.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'tower_fenrir',
    displayName: 'ATC Guy · Kennedy Tower',
    shortLabel: 'TWR: Guy (US · Firm)',
    voiceType: 'TOWER',
    language: 'en',
    accent: 'en-US',
    gender: 'M',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'am_fenrir',
      timbreDescription: 'Firm resonant American male radar controller',
      qualityGrade: 'C+',
      legacyPackId: 'tower_fenrir',
      bandpassHz: 1380,
      carrierCenterHz: 1290,
      pttClickHz: 940,
      avionicsHumHz: 115,
    },
    speed: 1.19,
    pitch: 1.0,
    stability: 0.88,
    sampleAudioUrl: '/voice-samples/tower_fenrir.wav',
    sampleText: 'American one zero one heavy, behind landing traffic, runway three one left, line up and wait.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'tower_kore',
    displayName: 'ATC Sonia · Clear Female Tower',
    shortLabel: 'TWR: Sonia (US · Clear)',
    voiceType: 'TOWER',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_heart',
      timbreDescription: 'Flagship crisp articulate female controller',
      qualityGrade: 'A',
      legacyPackId: 'tower_kore',
      bandpassHz: 1420,
      carrierCenterHz: 1320,
      pttClickHz: 960,
      avionicsHumHz: 105,
    },
    speed: 1.18,
    pitch: 1.0,
    stability: 0.92,
    sampleAudioUrl: '/voice-samples/tower_kore.wav',
    sampleText: 'Iranair seven one two, cleared I L S runway two niner right, report established.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },

  // === 1 APPROACH CONTROLLER ===
  {
    id: 'approach_zephyr',
    displayName: 'ATC Isabella · Terminal Approach',
    shortLabel: 'APP: Isabella (UK · Radar)',
    voiceType: 'APPROACH',
    language: 'en',
    accent: 'en-GB',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'bf_isabella',
      timbreDescription: 'Composed British female terminal radar director',
      qualityGrade: 'C',
      legacyPackId: 'tower_zephyr',
      bandpassHz: 1400,
      carrierCenterHz: 1270,
      pttClickHz: 900,
      avionicsHumHz: 108,
    },
    speed: 1.17,
    pitch: 1.0,
    stability: 0.90,
    sampleAudioUrl: '/voice-samples/approach_zephyr.wav',
    sampleText: 'Speedbird four five two, turn left heading one eight zero, descend three thousand feet, Q N H one zero one three.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },

  // === 1 GROUND CONTROLLER ===
  {
    id: 'ground_puck',
    displayName: 'ATC Puck · Apron & Ground',
    shortLabel: 'GND: Puck (US · Taxi)',
    voiceType: 'GROUND',
    language: 'en',
    accent: 'en-US',
    gender: 'M',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'am_puck',
      timbreDescription: 'Brisk energetic American male ground controller',
      qualityGrade: 'C+',
      legacyPackId: 'tower_puck',
      bandpassHz: 1340,
      carrierCenterHz: 1240,
      pttClickHz: 880,
      avionicsHumHz: 120,
    },
    speed: 1.21,
    pitch: 1.0,
    stability: 0.86,
    sampleAudioUrl: '/voice-samples/ground_puck.wav',
    sampleText: 'Delta one one four, vacate Bravo, contact ground one two one decimal niner.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },

  // === 10 DISTINCT PILOT VOICES ===
  {
    id: 'pilot_thomas',
    displayName: 'Capt Fable · UK Senior Line',
    shortLabel: 'Pilot: Fable (UK)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-GB',
    gender: 'M',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'bm_fable',
      timbreDescription: 'Crisp expressive British senior heavy captain',
      qualityGrade: 'C',
      legacyPackId: 'pilot_thomas',
      bandpassHz: 1480,
      carrierCenterHz: 1320,
      pttClickHz: 760,
      avionicsHumHz: 400,
    },
    speed: 1.18,
    pitch: 1.0,
    stability: 0.86,
    sampleAudioUrl: '/voice-samples/pilot_thomas.wav',
    sampleText: 'Left heading one eight zero, descending three thousand feet, Speedbird four five two.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_libby',
    displayName: 'FO Emma · UK Regional Crew',
    shortLabel: 'Pilot: Emma (UK)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-GB',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'bf_emma',
      timbreDescription: 'Clean articulate British female first officer',
      qualityGrade: 'B-',
      legacyPackId: 'pilot_libby',
      bandpassHz: 1560,
      carrierCenterHz: 1450,
      pttClickHz: 820,
      avionicsHumHz: 660,
    },
    speed: 1.19,
    pitch: 1.0,
    stability: 0.88,
    sampleAudioUrl: '/voice-samples/pilot_libby.wav',
    sampleText: 'Cleared I L S runway two seven right, report established, Virgin two one four.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_brian',
    displayName: 'Capt Michael · US Transatlantic',
    shortLabel: 'Pilot: Michael (US)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'M',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'am_michael',
      timbreDescription: 'Classic steady American male widebody captain',
      qualityGrade: 'C+',
      legacyPackId: 'pilot_brian',
      bandpassHz: 1500,
      carrierCenterHz: 1380,
      pttClickHz: 730,
      avionicsHumHz: 410,
    },
    speed: 1.18,
    pitch: 1.0,
    stability: 0.86,
    sampleAudioUrl: '/voice-samples/pilot_brian.wav',
    sampleText: 'Kennedy Director, American one zero one heavy, passing eight thousand feet, inbound.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_clara',
    displayName: 'Capt Bella · North American Jet',
    shortLabel: 'Pilot: Bella (US)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_bella',
      timbreDescription: 'High-clarity warm female airline captain',
      qualityGrade: 'A-',
      legacyPackId: 'pilot_clara',
      bandpassHz: 1580,
      carrierCenterHz: 1490,
      pttClickHz: 850,
      avionicsHumHz: 680,
    },
    speed: 1.17,
    pitch: 1.0,
    stability: 0.90,
    sampleAudioUrl: '/voice-samples/pilot_clara.wav',
    sampleText: 'Direct Lambourne, descending five thousand feet, Delta one one four.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_prabhat',
    displayName: 'Capt Aoede · International Heavy',
    shortLabel: 'Pilot: Aoede (Intl)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_aoede',
      timbreDescription: 'Poised warm widebody international captain',
      qualityGrade: 'C+',
      legacyPackId: 'pilot_prabhat',
      bandpassHz: 1490,
      carrierCenterHz: 1340,
      pttClickHz: 750,
      avionicsHumHz: 395,
    },
    speed: 1.17,
    pitch: 1.0,
    stability: 0.86,
    sampleAudioUrl: '/voice-samples/pilot_prabhat.wav',
    sampleText: 'Mehrabad Tower, Iranair seven one two, holding short runway two niner left, ready.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_connor',
    displayName: 'Capt Sarah · Euro-Atlantic Crew',
    shortLabel: 'Pilot: Sarah (EU)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_sarah',
      timbreDescription: 'Crisp articulate Euro-Atlantic line captain',
      qualityGrade: 'C+',
      legacyPackId: 'pilot_connor',
      bandpassHz: 1540,
      carrierCenterHz: 1420,
      pttClickHz: 790,
      avionicsHumHz: 650,
    },
    speed: 1.19,
    pitch: 1.0,
    stability: 0.87,
    sampleAudioUrl: '/voice-samples/pilot_connor.wav',
    sampleText: 'Speed one eight zero knots, Lufthansa eight zero two.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_nova',
    displayName: 'Capt Nova · Express Charter',
    shortLabel: 'Pilot: Nova (US)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_nova',
      timbreDescription: 'Focused crisp mid-register female charter captain',
      qualityGrade: 'C',
      legacyPackId: 'pilot_clara',
      bandpassHz: 1590,
      carrierCenterHz: 1520,
      pttClickHz: 870,
      avionicsHumHz: 700,
    },
    speed: 1.20,
    pitch: 1.0,
    stability: 0.86,
    sampleAudioUrl: '/voice-samples/pilot_nova.wav',
    sampleText: 'Established I L S runway two seven right, gear down, Air France two two eight.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_liam',
    displayName: 'FO Nicole · Narrowbody Ops',
    shortLabel: 'Pilot: Nicole (US)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_nicole',
      timbreDescription: 'Close-mic headset clear narrowbody first officer',
      qualityGrade: 'B-',
      legacyPackId: 'pilot_brian',
      bandpassHz: 1530,
      carrierCenterHz: 1460,
      pttClickHz: 810,
      avionicsHumHz: 670,
    },
    speed: 1.20,
    pitch: 1.0,
    stability: 0.85,
    sampleAudioUrl: '/voice-samples/pilot_liam.wav',
    sampleText: 'Traffic in sight, climbing flight level one two zero, United three four zero.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_alice',
    displayName: 'Capt Kore · Long-Haul Cargo',
    shortLabel: 'Pilot: Kore (Cargo)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_kore',
      timbreDescription: 'Calm poised long-haul cargo captain',
      qualityGrade: 'C+',
      legacyPackId: 'pilot_libby',
      bandpassHz: 1550,
      carrierCenterHz: 1390,
      pttClickHz: 840,
      avionicsHumHz: 420,
    },
    speed: 1.17,
    pitch: 1.0,
    stability: 0.88,
    sampleAudioUrl: '/voice-samples/pilot_alice.wav',
    sampleText: 'Going around, climbing three thousand feet, Emirates three one zero.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
  {
    id: 'pilot_daniel',
    displayName: 'Capt Alloy · Night Freighter',
    shortLabel: 'Pilot: Alloy (Night)',
    voiceType: 'PILOT',
    language: 'en',
    accent: 'en-US',
    gender: 'F',
    modelRef: 'Kokoro-82M-v1.0-ONNX',
    voiceConfig: {
      kokoroVoiceId: 'af_alloy',
      timbreDescription: 'Understated balanced night freighter captain',
      qualityGrade: 'C',
      legacyPackId: 'pilot_connor',
      bandpassHz: 1470,
      carrierCenterHz: 1280,
      pttClickHz: 745,
      avionicsHumHz: 395,
    },
    speed: 1.18,
    pitch: 1.0,
    stability: 0.86,
    sampleAudioUrl: '/voice-samples/pilot_daniel.wav',
    sampleText: 'Hold Ockham as published, Qatari five zero eight.',
    enabled: true,
    updatedAt: '2026-12-09T00:00:00.000Z',
  },
];
