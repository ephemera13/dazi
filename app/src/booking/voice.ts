import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  type AndroidAudioEncoder,
  type AndroidOutputFormat,
  type RecordingOptions,
} from "expo-audio";
import { File } from "expo-file-system";
import { z } from "zod";

import { publicEnv } from "@/lib/env";

import { DEMO_USER_ID } from "./parse";

/**
 * 语音约练：录音 → 交给 B 转成文字 → 文字进入和手动输入相同的解析流程。
 *
 * 按 README 的约定，语音识别用阿里云，凭证只放在 B 的后端。
 * 前端只负责录音和上传录音文件，识别由后端完成；
 * 录音文件在转写结束（成功或失败）后立即删除，不长期保存原始语音。
 */

/** B 需要提供的转写接口 */
export const TRANSCRIBE_ENDPOINT = "/api/v1/voice/transcribe";

/** 单次录音的最长时长，到时间自动结束并开始转写 */
export const VOICE_MAX_SECONDS = 30;

/** 转写接口的返回：沿用 B 的统一信封 { data, meta } */
const transcribeResponseSchema = z.object({
  data: z.object({ text: z.string() }),
});

/** 语音输入失败的原因 */
export type VoiceErrorCode =
  | "permission_denied" // 没有麦克风权限
  | "no_speech" // 没有录到可转写的语音
  | "service_unavailable" // B 的转写服务不可用或尚未提供
  | "failed"; // 转写失败

const ERROR_MESSAGES: Record<VoiceErrorCode, string> = {
  permission_denied: "没有麦克风权限，可以继续用文字输入约练。",
  no_speech: "没有听清，可以再说一次，或者直接用文字输入。",
  service_unavailable: "语音转文字服务还没有接通，请先用文字输入。",
  failed: "语音没有转成文字，请再试一次，或者直接用文字输入。",
};

export class VoiceError extends Error {
  constructor(readonly code: VoiceErrorCode) {
    super(ERROR_MESSAGES[code]);
    this.name = "VoiceError";
  }
}

export function voiceErrorMessage(error: unknown): string {
  return error instanceof VoiceError ? error.message : ERROR_MESSAGES.failed;
}

const ANDROID_FORMAT: AndroidOutputFormat = "mpeg4";
const ANDROID_ENCODER: AndroidAudioEncoder = "aac";

/**
 * 录音参数：单声道、16k 采样率的 m4a，适合语音识别，文件也小。
 * 各平台可以单独覆盖的字段有限，声道数统一由顶部的 numberOfChannels 决定。
 */
const RECORDING_OPTIONS: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 48000,
  ios: {
    extension: ".m4a",
    sampleRate: 16000,
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
  },
  android: {
    extension: ".m4a",
    sampleRate: 16000,
    outputFormat: ANDROID_FORMAT,
    audioEncoder: ANDROID_ENCODER,
  },
  web: {
    bitsPerSecond: 48000,
  },
};

/** 页面需要用到的录音能力，测试时可以换成假的实现 */
export type Recorder = {
  record(): void;
  stop(): Promise<void>;
  uri: string | null;
};

export type RecorderFactory = () => Recorder;

/** 新建一个录音器。每次录音都用新的实例，录音停止后不能复用 */
export const createRecorder: RecorderFactory = () => {
  // AudioRecorder 在类型声明里存在，只是 lint 规则解析不到这个属性
  // eslint-disable-next-line import/namespace
  const { AudioRecorder } = AudioModule;
  return new AudioRecorder(RECORDING_OPTIONS);
};

/** 是否已有麦克风权限，没有时向用户申请一次 */
export async function ensureMicrophonePermission(): Promise<boolean> {
  const current = await getRecordingPermissionsAsync();
  if (current.granted) return true;
  const asked = await requestRecordingPermissionsAsync();
  return asked.granted;
}

/** 删除录音文件。删除失败不阻塞流程 */
export function discardRecording(uri: string | null): void {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // 文件可能已经不存在，或系统稍后会清理缓存目录
  }
}

/**
 * 把录音交给 B 转成文字。
 * 无论成功还是失败，都会删除本地录音文件。
 */
export async function transcribeRecording(
  uri: string,
  userId: string = DEMO_USER_ID,
): Promise<string> {
  try {
    const form = new FormData();
    form.append("user_id", userId);
    form.append("file", {
      uri,
      name: "voice.m4a",
      type: "audio/mp4",
    } as unknown as Blob);

    let response: Response;
    try {
      response = await fetch(
        `${publicEnv.EXPO_PUBLIC_API_BASE_URL}${TRANSCRIBE_ENDPOINT}`,
        {
          method: "POST",
          headers: { Accept: "application/json" },
          body: form,
        },
      );
    } catch {
      throw new VoiceError("service_unavailable");
    }

    if (response.status === 404 || response.status === 501) {
      throw new VoiceError("service_unavailable");
    }
    if (!response.ok) {
      throw new VoiceError("failed");
    }

    let text: string;
    try {
      const payload = await transcribeResponseSchema.parseAsync(await response.json());
      text = payload.data.text.trim();
    } catch {
      throw new VoiceError("failed");
    }

    if (!text) throw new VoiceError("no_speech");
    return text;
  } finally {
    discardRecording(uri);
  }
}

/** 语音输入进行到哪一步 */
export type VoicePhase = "idle" | "recording" | "transcribing";

export type VoiceSession = {
  /** 开始录音。没有麦克风权限时抛出 VoiceError */
  start(): Promise<void>;
  /** 结束录音并转成文字，返回转写结果；被取消时返回 null */
  stop(): Promise<string | null>;
  /** 取消本次录音，录音文件会删除 */
  cancel(): void;
  /** 页面卸载时调用，等同于 cancel */
  dispose(): void;
};

export type VoiceSessionDeps = {
  createRecorder: RecorderFactory;
  transcribe: (uri: string) => Promise<string>;
  hasPermission: () => Promise<boolean>;
  onPhase: (phase: VoicePhase) => void;
  onElapsed: (seconds: number) => void;
  /** 录音多少秒后自动结束，默认 30 秒 */
  maxSeconds?: number;
};

/** 计时用到的定时器，测试时可以替换 */
type Timers = {
  setInterval: typeof globalThis.setInterval;
  clearInterval: typeof globalThis.clearInterval;
};

/**
 * 管理一次语音输入的完整过程：待机 → 录音中 → 转写中 → 待机。
 * 页面只和它打交道，不直接操作录音器。
 */
export function createVoiceSession(
  deps: VoiceSessionDeps,
  timers: Timers = {
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  },
): VoiceSession {
  const maxSeconds = deps.maxSeconds ?? VOICE_MAX_SECONDS;

  let phase: VoicePhase = "idle";
  // 正在申请麦克风权限，这时还不算开始录音
  let requesting = false;
  let recorder: Recorder | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let seconds = 0;
  // 每次开始录音加一；取消后，仍在进行中的转写结果会被丢弃
  let runId = 0;

  const setPhase = (next: VoicePhase) => {
    phase = next;
    deps.onPhase(next);
  };

  const stopTimer = () => {
    if (timer !== null) {
      timers.clearInterval(timer);
      timer = null;
    }
  };

  const releaseRecorder = (current: Recorder) => {
    // 停止后才能拿到文件地址；这里只为删除文件，不使用录音内容
    void current.stop().then(
      () => discardRecording(current.uri),
      () => discardRecording(current.uri),
    );
  };

  const startRecording = async () => {
    if (phase !== "idle" || requesting) return;

    requesting = true;
    let granted: boolean;
    try {
      granted = await deps.hasPermission();
    } catch {
      granted = false;
    } finally {
      requesting = false;
    }
    if (!granted) throw new VoiceError("permission_denied");

    // 申请权限期间用户可能已经取消，这时不再开始录音
    if (phase !== "idle") return;

    recorder = deps.createRecorder();
    seconds = 0;
    deps.onElapsed(0);
    runId += 1;
    setPhase("recording");
    recorder.record();

    timer = timers.setInterval(() => {
      seconds += 1;
      deps.onElapsed(seconds);
      if (seconds >= maxSeconds) {
        stopTimer();
        void stopRecording();
      }
    }, 1000);
  };

  const stopRecording = async (): Promise<string | null> => {
    if (phase !== "recording" || !recorder) return null;

    stopTimer();
    setPhase("transcribing");
    const current = recorder;
    const currentRun = runId;
    recorder = null;

    try {
      await current.stop();
      const uri = current.uri;
      if (!uri) throw new VoiceError("no_speech");
      const text = await deps.transcribe(uri);
      // 转写期间被取消：结果作废
      return currentRun === runId ? text : null;
    } finally {
      if (currentRun === runId) setPhase("idle");
    }
  };

  const cancel = () => {
    runId += 1;
    stopTimer();

    if (phase === "recording" && recorder) {
      const current = recorder;
      recorder = null;
      setPhase("idle");
      releaseRecorder(current);
      return;
    }

    if (phase !== "idle") setPhase("idle");
  };

  return {
    start: startRecording,
    stop: stopRecording,
    cancel,
    dispose: cancel,
  };
}
