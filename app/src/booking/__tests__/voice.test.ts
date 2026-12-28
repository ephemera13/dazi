import {
  TRANSCRIBE_ENDPOINT,
  VOICE_MAX_SECONDS,
  VoiceError,
  createRecorder,
  createVoiceSession,
  ensureMicrophonePermission,
  transcribeRecording,
  voiceErrorMessage,
  type Recorder,
  type VoicePhase,
} from "@/booking/voice";

/** 被删除的录音文件地址，用来确认录音没有留下来 */
const deletedUris: string[] = [];

jest.mock("expo-audio", () => ({
  AudioModule: { AudioRecorder: jest.fn() },
  AudioQuality: { HIGH: 96 },
  IOSOutputFormat: { MPEG4AAC: "aac " },
  getRecordingPermissionsAsync: jest.fn(),
  requestRecordingPermissionsAsync: jest.fn(),
}));

jest.mock("expo-file-system", () => ({
  File: jest.fn().mockImplementation((uri: string) => ({
    uri,
    exists: true,
    delete: jest.fn(() => {
      deletedUris.push(uri);
    }),
  })),
}));

const globalFetch = globalThis.fetch;

function mockFetchOnce(status: number, body: unknown = {}) {
  const fetchMock = jest.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
  Object.defineProperty(globalThis, "fetch", {
    configurable: true,
    value: fetchMock,
  });
  return fetchMock;
}

function restoreFetch() {
  Object.defineProperty(globalThis, "fetch", { configurable: true, value: globalFetch });
}

describe("语音转文字：交给 B 的转写接口", () => {
  beforeEach(() => {
    deletedUris.length = 0;
  });

  afterEach(() => {
    restoreFetch();
  });

  it("把录音和用户编号上传到转写接口，返回文字并删除录音", async () => {
    const fetchMock = mockFetchOnce(200, {
      data: { text: "  今晚七点找搭子一起去操场散步30分钟  " },
      meta: { source: "aliyun", version: "v1" },
    });

    const text = await transcribeRecording("file:///cache/voice.m4a");

    expect(text).toBe("今晚七点找搭子一起去操场散步30分钟");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(new RegExp(`${TRANSCRIBE_ENDPOINT}$`));
    expect(init.method).toBe("POST");

    const form = init.body as unknown as {
      append: jest.Mock;
      forEach(callback: (value: unknown, name: string) => void): void;
    };
    const fields: Record<string, unknown> = {};
    form.forEach((value, name) => {
      fields[name] = value;
    });
    expect(Object.keys(fields)).toEqual(["user_id", "file"]);
    expect(fields.user_id).toBe("demo_user_001");
  });

  it("B 还没有提供转写接口时，提示服务未接通，并删除录音", async () => {
    mockFetchOnce(404, {});

    await expect(transcribeRecording("file:///cache/voice.m4a")).rejects.toMatchObject({
      code: "service_unavailable",
    });
    expect(deletedUris).toEqual(["file:///cache/voice.m4a"]);
  });

  it("B 没有启动时同样提示服务未接通，并删除录音", async () => {
    const fetchMock = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
    Object.defineProperty(globalThis, "fetch", { configurable: true, value: fetchMock });

    await expect(transcribeRecording("file:///cache/voice.m4a")).rejects.toMatchObject({
      code: "service_unavailable",
    });
    expect(deletedUris).toEqual(["file:///cache/voice.m4a"]);
  });

  it("转写接口出错时不伪造结果，并删除录音", async () => {
    mockFetchOnce(500, {});

    await expect(transcribeRecording("file:///cache/voice.m4a")).rejects.toMatchObject({
      code: "failed",
    });
    expect(deletedUris).toEqual(["file:///cache/voice.m4a"]);
  });

  it("没有听清时提示再说一次", async () => {
    mockFetchOnce(200, { data: { text: "   " } });

    await expect(transcribeRecording("file:///cache/voice.m4a")).rejects.toMatchObject({
      code: "no_speech",
    });
  });

  it("没有麦克风权限时返回 false", async () => {
    const audio = jest.requireMock("expo-audio") as {
      getRecordingPermissionsAsync: jest.Mock;
      requestRecordingPermissionsAsync: jest.Mock;
    };
    audio.getRecordingPermissionsAsync.mockResolvedValue({ granted: false });
    audio.requestRecordingPermissionsAsync.mockResolvedValue({ granted: false });

    await expect(ensureMicrophonePermission()).resolves.toBe(false);
    expect(audio.requestRecordingPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it("已经有麦克风权限时不重复申请", async () => {
    const audio = jest.requireMock("expo-audio") as {
      getRecordingPermissionsAsync: jest.Mock;
      requestRecordingPermissionsAsync: jest.Mock;
    };
    audio.getRecordingPermissionsAsync.mockResolvedValue({ granted: true });
    audio.requestRecordingPermissionsAsync.mockClear();

    await expect(ensureMicrophonePermission()).resolves.toBe(true);
    expect(audio.requestRecordingPermissionsAsync).not.toHaveBeenCalled();
  });

  it("新建录音器时使用语音识别用的录音参数", () => {
    const audio = jest.requireMock("expo-audio") as {
      AudioModule: { AudioRecorder: jest.Mock };
    };
    audio.AudioModule.AudioRecorder.mockClear();

    createRecorder();

    expect(audio.AudioModule.AudioRecorder).toHaveBeenCalledWith(
      expect.objectContaining({ sampleRate: 16000, numberOfChannels: 1 }),
    );
  });

  it("每种失败都有不归因用户的提示", () => {
    expect(voiceErrorMessage(new VoiceError("service_unavailable"))).toBe(
      "语音转文字服务还没有接通，请先用文字输入。",
    );
    expect(voiceErrorMessage(new Error("别的错误"))).toBe(
      "语音没有转成文字，请再试一次，或者直接用文字输入。",
    );
  });
});

/** 可以控制开始、停止和文件的假录音器 */
function fakeRecorder(uri: string | null = "file:///cache/voice.m4a") {
  const recorder: Recorder & { stopped: boolean } = {
    uri: null,
    stopped: false,
    record: jest.fn(),
    stop: jest.fn(async () => {
      recorder.stopped = true;
      recorder.uri = uri;
    }),
  };
  return recorder;
}

type Harness = {
  phases: VoicePhase[];
  elapsed: number[];
  recorders: (Recorder & { stopped: boolean })[];
  transcribe: jest.Mock;
  hasPermission: jest.Mock;
};

function setup(options: { granted?: boolean; maxSeconds?: number } = {}) {
  const harness: Harness = {
    phases: [],
    elapsed: [],
    recorders: [],
    transcribe: jest.fn(async () => "今晚七点找搭子一起去操场散步30分钟"),
    hasPermission: jest.fn(async () => options.granted ?? true),
  };

  const session = createVoiceSession(
    {
      createRecorder: () => {
        const recorder = fakeRecorder();
        harness.recorders.push(recorder);
        return recorder;
      },
      transcribe: harness.transcribe,
      hasPermission: harness.hasPermission,
      onPhase: (phase) => harness.phases.push(phase),
      onElapsed: (seconds) => harness.elapsed.push(seconds),
      maxSeconds: options.maxSeconds,
    },
    { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval },
  );

  return { session, harness };
}

/** 第一次录音用的录音器；没有录音器时说明测试前置条件不成立 */
function firstRecorder(harness: Harness) {
  const recorder = harness.recorders[0];
  if (!recorder) throw new Error("测试里应该已经开始录音");
  return recorder;
}

describe("语音输入的状态切换", () => {
  beforeEach(() => {
    deletedUris.length = 0;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("没有麦克风权限时不开始录音", async () => {
    const { session, harness } = setup({ granted: false });

    await expect(session.start()).rejects.toMatchObject({ code: "permission_denied" });
    expect(harness.recorders).toHaveLength(0);
    expect(harness.phases).toEqual([]);
  });

  it("录音中 → 转写中 → 待机，转写结果交给解析流程", async () => {
    const { session, harness } = setup();

    await session.start();
    expect(harness.phases).toEqual(["recording"]);
    expect(firstRecorder(harness).record).toHaveBeenCalledTimes(1);

    const text = await session.stop();

    expect(text).toBe("今晚七点找搭子一起去操场散步30分钟");
    expect(harness.phases).toEqual(["recording", "transcribing", "idle"]);
    expect(harness.transcribe).toHaveBeenCalledWith("file:///cache/voice.m4a");
  });

  it("录音时每秒更新计时", async () => {
    jest.useFakeTimers();
    const { session, harness } = setup();

    await session.start();
    jest.advanceTimersByTime(3000);
    session.cancel();

    expect(harness.elapsed).toEqual([0, 1, 2, 3]);
  });

  it("到最长时长时自动停止并转写", async () => {
    jest.useFakeTimers();
    const { session, harness } = setup();

    await session.start();
    jest.advanceTimersByTime(VOICE_MAX_SECONDS * 1000);

    // 停止和转写是异步的，等它们完成
    for (let i = 0; i < 5; i += 1) {
      await Promise.resolve();
    }
    jest.advanceTimersByTime(5000);

    expect(harness.phases[harness.phases.length - 1]).toBe("idle");
    expect(harness.elapsed[harness.elapsed.length - 1]).toBe(VOICE_MAX_SECONDS);
    expect(harness.transcribe).toHaveBeenCalledTimes(1);
    await expect(session.stop()).resolves.toBeNull();
  });

  it("转写失败时回到待机，错误交给页面显示", async () => {
    const { session, harness } = setup();
    harness.transcribe.mockRejectedValue(new VoiceError("service_unavailable"));

    await session.start();
    await expect(session.stop()).rejects.toMatchObject({ code: "service_unavailable" });
    expect(harness.phases[harness.phases.length - 1]).toBe("idle");
  });

  it("录音中取消：停止录音，不转写", async () => {
    const { session, harness } = setup();

    await session.start();
    session.cancel();

    expect(harness.phases).toEqual(["recording", "idle"]);
    expect(firstRecorder(harness).stop).toHaveBeenCalledTimes(1);
    await expect(session.stop()).resolves.toBeNull();
  });

  it("转写中取消：转写结果作废", async () => {
    let finishTranscribe: (text: string) => void = () => undefined;
    const { session, harness } = setup();
    harness.transcribe.mockImplementation(
      () => new Promise<string>((resolve) => (finishTranscribe = resolve)),
    );

    await session.start();
    const pending = session.stop();
    expect(harness.phases).toEqual(["recording", "transcribing"]);

    // 等录音停止、转写请求发出后，再取消
    await Promise.resolve();
    await Promise.resolve();
    expect(harness.transcribe).toHaveBeenCalledTimes(1);

    session.cancel();
    expect(harness.phases[harness.phases.length - 1]).toBe("idle");

    finishTranscribe("不该被采用的结果");
    await expect(pending).resolves.toBeNull();
  });

  it("页面离开时停止录音", async () => {
    const { session, harness } = setup();

    await session.start();
    session.dispose();

    expect(harness.phases[harness.phases.length - 1]).toBe("idle");
  });

  it("每次开始录音都用新的录音器", async () => {
    const { session, harness } = setup();

    await session.start();
    await session.stop();
    await session.start();
    session.dispose();

    expect(harness.recorders).toHaveLength(2);
  });
});
