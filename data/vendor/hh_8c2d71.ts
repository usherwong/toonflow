/**
 * Toonflow AI供应商模板 - HappyHorse
 * @version 2.0
 */

type VideoMode =
  | "singleImage"
  | "startEndRequired"
  | "endFrameOptional"
  | "startFrameOptional"
  | "text"
  | (`videoReference:${number}` | `imageReference:${number}` | `audioReference:${number}`)[];

interface TextModel {
  name: string;
  modelName: string;
  type: "text";
  think: boolean;
}

interface ImageModel {
  name: string;
  modelName: string;
  type: "image";
  mode: ("text" | "singleImage" | "multiReference")[];
  associationSkills?: string;
}

interface VideoModel {
  name: string;
  modelName: string;
  type: "video";
  mode: VideoMode[];
  associationSkills?: string;
  audio: "optional" | false | true;
  durationResolutionMap: { duration: number[]; resolution: string[] }[];
}

interface TTSModel {
  name: string;
  modelName: string;
  type: "tts";
  voices: { title: string; voice: string }[];
}

interface VendorConfig {
  id: string;
  version: string;
  name: string;
  author: string;
  description?: string;
  icon?: string;
  inputs: { key: string; label: string; type: "text" | "password" | "url"; required: boolean; placeholder?: string }[];
  inputValues: Record<string, string>;
  models: (TextModel | ImageModel | VideoModel | TTSModel)[];
}

type ReferenceList =
  | { type: "image"; sourceType?: "base64"; base64?: string }
  | { type: "audio"; sourceType?: "base64"; base64?: string }
  | { type: "video"; sourceType?: "base64"; base64?: string };

interface ImageConfig {
  prompt: string;
  referenceList?: Extract<ReferenceList, { type: "image" }>[];
  size: "1K" | "2K" | "4K";
  aspectRatio: `${number}:${number}`;
}

interface VideoConfig {
  duration: number;
  resolution: string;
  aspectRatio: "16:9" | "9:16";
  prompt: string;
  referenceList?: ReferenceList[];
  audio?: boolean;
  mode: VideoMode[];
}

interface TTSConfig {
  text: string;
  voice: string;
  speechRate: number;
  pitchRate: number;
  volume: number;
  referenceList?: Extract<ReferenceList, { type: "audio" }>[];
}

interface PollResult {
  completed: boolean;
  data?: string;
  error?: string;
}

declare const axios: any;
declare const logger: (msg: string) => void;
declare const jsonwebtoken: any;
declare const zipImage: (base64: string, size: number) => Promise<string>;
declare const zipImageResolution: (base64: string, w: number, h: number) => Promise<string>;
declare const mergeImages: (base64Arr: string[], maxSize?: string) => Promise<string>;
declare const base64ToOssUrl: (data: string, fileName?: string) => Promise<string>;
declare const urlToBase64: (url: string) => Promise<string>;
declare const pollTask: (fn: () => Promise<PollResult>, interval?: number, timeout?: number) => Promise<PollResult>;
declare const createOpenAI: any;
declare const createDeepSeek: any;
declare const createZhipu: any;
declare const createQwen: any;
declare const createAnthropic: any;
declare const createOpenAICompatible: any;
declare const createXai: any;
declare const createMinimax: any;
declare const createGoogleGenerativeAI: any;
declare const exports: {
  vendor: VendorConfig;
  textRequest: (m: TextModel, t: boolean, tl: 0 | 1 | 2 | 3) => any;
  imageRequest: (c: ImageConfig, m: ImageModel) => Promise<string>;
  videoRequest: (c: VideoConfig, m: VideoModel) => Promise<string>;
  ttsRequest: (c: TTSConfig, m: TTSModel) => Promise<string>;
  checkForUpdates?: () => Promise<{ hasUpdate: boolean; latestVersion: string; notice: string }>;
  updateVendor?: () => Promise<string>;
};

const vendor: VendorConfig = {
  id: "hh_8c2d71",
  version: "2.0",
  author: "Toonflow",
  name: "HappyHorse",
  description: "Tokendance HappyHorse 视频模型接入。当前支持文生视频，后续可扩展图生视频、Reference to Video、Video Edit。",
  icon: "",
  inputs: [
    { key: "apiKey", label: "API密钥", type: "password", required: true },
    {
      key: "baseUrl",
      label: "请求地址",
      type: "url",
      required: true,
      placeholder: "示例：https://tokendance.space/gateway/alibaba/happyhorse/v1",
    },
    { key: "seed", label: "随机种子", type: "text", required: false, placeholder: "可选，0-2147483647，留空则随机" },
  ],
  inputValues: {
    apiKey: "",
    baseUrl: "https://tokendance.space/gateway/alibaba/happyhorse/v1",
    seed: "",
  },
  models: [
    {
      name: "HappyHorse 文生视频",
      modelName: "happyhorse-1.0-t2v",
      type: "video",
      mode: ["text"],
      audio: "optional",
      durationResolutionMap: [
        {
          duration: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          resolution: ["720P", "1080P"],
        },
      ],
      associationSkills: "支持文生视频；watermark 固定为 false；seed 可在供应商配置中选填。",
    },
    {
      name: "HappyHorse 图生视频",
      modelName: "happyhorse-1.0-i2v",
      type: "video",
      mode: [["imageReference:1"]],
      audio: "optional",
      durationResolutionMap: [
        {
          duration: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          resolution: ["720P", "1080P"],
        },
      ],
      associationSkills: "支持单张首帧图生视频；参考图会自动上传 OSS 后以 HTTPS URL 传入。",
    },
    {
      name: "HappyHorse 参考生视频",
      modelName: "happyhorse-1.0-r2v",
      type: "video",
      mode: [["imageReference:9"]],
      audio: "optional",
      durationResolutionMap: [
        {
          duration: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          resolution: ["720P", "1080P"],
        },
      ],
      associationSkills: "支持 1-9 张参考图；可在提示词中用 [Image 1]、[Image 2] 指代参考图。",
    },
    {
      name: "HappyHorse 视频编辑",
      modelName: "happyhorse-1.0-video-edit",
      type: "video",
      mode: [["videoReference:1", "imageReference:5"]],
      audio: "optional",
      durationResolutionMap: [
        {
          duration: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
          resolution: ["720P", "1080P"],
        },
      ],
      associationSkills: "支持 1 个待编辑视频，可选 0-5 张参考图；watermark 固定为 false，声音默认保留原视频。",
    },
  ],
};

const getBaseUrl = () => vendor.inputValues.baseUrl.replace(/\/+$/, "");

const joinUrl = (base: string, path: string) => `${base.replace(/\/+$/, "")}${path.startsWith("/") ? "" : "/"}${path}`;

const getHeaders = () => {
  if (!vendor.inputValues.apiKey) throw new Error("缺少 API Key");
  return {
    "Content-Type": "application/json",
    "X-DashScope-Async": "enable",
    Authorization: `Bearer ${vendor.inputValues.apiKey.replace(/^Bearer\s+/i, "")}`,
  };
};

const clampInteger = (value: unknown, min: number, max: number, fallback: number): number => {
  const num = Math.round(Number(value));
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
};

const normalizeResolution = (value: unknown): "720P" | "1080P" => {
  const text = String(value || "").toUpperCase();
  return text === "720P" ? "720P" : "1080P";
};

const normalizeRatio = (value: unknown): "16:9" | "9:16" | "1:1" | "4:3" | "3:4" => {
  const text = String(value || "");
  if (["16:9", "9:16", "1:1", "4:3", "3:4"].includes(text)) return text as "16:9" | "9:16" | "1:1" | "4:3" | "3:4";
  return "16:9";
};

const getSeed = (): number | undefined => {
  const raw = String(vendor.inputValues.seed || "").trim();
  if (!raw) return undefined;
  const seed = Number(raw);
  if (!Number.isInteger(seed) || seed < 0 || seed > 2147483647) throw new Error("seed 必须是 0-2147483647 之间的整数");
  return seed;
};

const getSubmitError = (data: any): string => {
  return data?.message || data?.output?.message || data?.output?.error?.message || data?.code || "未知错误";
};

const submitTextToVideo = async (config: VideoConfig, model: VideoModel): Promise<string> => {
  const body: Record<string, any> = {
    model: model.modelName,
    input: {
      prompt: config.prompt || "",
    },
    parameters: {
      resolution: normalizeResolution(config.resolution),
      ratio: normalizeRatio(config.aspectRatio),
      duration: clampInteger(config.duration, 3, 15, 5),
      watermark: false,
    },
  };

  const seed = getSeed();
  if (seed !== undefined) body.parameters.seed = seed;

  logger(
    `[HappyHorse 视频] 提交文生视频任务，模型: ${model.modelName}, 分辨率: ${body.parameters.resolution}, 比例: ${body.parameters.ratio}, 时长: ${body.parameters.duration}s`,
  );
  const resp = await axios.post(joinUrl(getBaseUrl(), "/video-synthesis"), body, { headers: getHeaders() });
  const data = resp.data;

  if (data?.code || data?.message) throw new Error(`任务提交失败：${getSubmitError(data)}`);
  const taskId = data?.output?.task_id;
  if (!taskId) throw new Error(`任务提交失败：未返回 task_id。原始响应：${JSON.stringify(data).slice(0, 500)}`);
  return taskId;
};

const buildCommonParameters = (config: VideoConfig): Record<string, any> => {
  const parameters: Record<string, any> = {
    resolution: normalizeResolution(config.resolution),
    duration: clampInteger(config.duration, 3, 15, 5),
    watermark: false,
  };

  const seed = getSeed();
  if (seed !== undefined) parameters.seed = seed;
  return parameters;
};

const submitImageToVideo = async (config: VideoConfig, model: VideoModel): Promise<string> => {
  const imageRefs = (config.referenceList || []).filter((ref) => ref.type === "image" && ref.base64);
  if (imageRefs.length < 1) throw new Error("HappyHorse 图生视频需要 1 张首帧参考图");

  const firstFrameUrl = await base64ToOssUrl(imageRefs[0].base64!, `first-frame-${Date.now()}.png`);
  const body: Record<string, any> = {
    model: model.modelName,
    input: {
      ...(config.prompt ? { prompt: config.prompt } : {}),
      media: [{ type: "first_frame", url: firstFrameUrl }],
    },
    parameters: buildCommonParameters(config),
  };

  logger(
    `[HappyHorse 视频] 提交图生视频任务，模型: ${model.modelName}, 分辨率: ${body.parameters.resolution}, 时长: ${body.parameters.duration}s`,
  );
  const resp = await axios.post(joinUrl(getBaseUrl(), "/video-synthesis"), body, { headers: getHeaders() });
  const data = resp.data;

  if (data?.code || data?.message) throw new Error(`任务提交失败：${getSubmitError(data)}`);
  const taskId = data?.output?.task_id;
  if (!taskId) throw new Error(`任务提交失败：未返回 task_id。原始响应：${JSON.stringify(data).slice(0, 500)}`);
  return taskId;
};

const submitReferenceToVideo = async (config: VideoConfig, model: VideoModel): Promise<string> => {
  const imageRefs = (config.referenceList || []).filter((ref) => ref.type === "image" && ref.base64).slice(0, 9);
  if (imageRefs.length < 1) throw new Error("HappyHorse 参考生视频需要 1-9 张参考图");

  const media = await Promise.all(
    imageRefs.map(async (ref, index) => ({
      type: "reference_image",
      url: await base64ToOssUrl(ref.base64!, `reference-${index + 1}-${Date.now()}.png`),
    })),
  );

  const body: Record<string, any> = {
    model: model.modelName,
    input: {
      prompt: config.prompt || "",
      media,
    },
    parameters: {
      ...buildCommonParameters(config),
      ratio: normalizeRatio(config.aspectRatio),
    },
  };

  logger(
    `[HappyHorse 视频] 提交参考生视频任务，模型: ${model.modelName}, 参考图: ${media.length}, 分辨率: ${body.parameters.resolution}, 比例: ${body.parameters.ratio}, 时长: ${body.parameters.duration}s`,
  );
  const resp = await axios.post(joinUrl(getBaseUrl(), "/video-synthesis"), body, { headers: getHeaders() });
  const data = resp.data;

  if (data?.code || data?.message) throw new Error(`任务提交失败：${getSubmitError(data)}`);
  const taskId = data?.output?.task_id;
  if (!taskId) throw new Error(`任务提交失败：未返回 task_id。原始响应：${JSON.stringify(data).slice(0, 500)}`);
  return taskId;
};

const submitVideoEdit = async (config: VideoConfig, model: VideoModel): Promise<string> => {
  const videoRefs = (config.referenceList || []).filter((ref) => ref.type === "video" && ref.base64);
  if (videoRefs.length < 1) throw new Error("HappyHorse 视频编辑需要 1 个待编辑视频");

  const imageRefs = (config.referenceList || []).filter((ref) => ref.type === "image" && ref.base64).slice(0, 5);
  const videoUrl = await base64ToOssUrl(videoRefs[0].base64!, `edit-source-${Date.now()}.mp4`);
  const referenceImages = await Promise.all(
    imageRefs.map(async (ref, index) => ({
      type: "reference_image",
      url: await base64ToOssUrl(ref.base64!, `edit-reference-${index + 1}-${Date.now()}.png`),
    })),
  );

  const body: Record<string, any> = {
    model: model.modelName,
    input: {
      prompt: config.prompt || "",
      media: [{ type: "video", url: videoUrl }, ...referenceImages],
    },
    parameters: {
      resolution: normalizeResolution(config.resolution),
      watermark: false,
      audio_setting: "origin",
    },
  };

  const seed = getSeed();
  if (seed !== undefined) body.parameters.seed = seed;

  logger(
    `[HappyHorse 视频] 提交视频编辑任务，模型: ${model.modelName}, 参考图: ${referenceImages.length}, 分辨率: ${body.parameters.resolution}, audio_setting=${body.parameters.audio_setting}`,
  );
  const resp = await axios.post(joinUrl(getBaseUrl(), "/video-synthesis"), body, { headers: getHeaders() });
  const data = resp.data;

  if (data?.code || data?.message) throw new Error(`任务提交失败：${getSubmitError(data)}`);
  const taskId = data?.output?.task_id;
  if (!taskId) throw new Error(`任务提交失败：未返回 task_id。原始响应：${JSON.stringify(data).slice(0, 500)}`);
  return taskId;
};

const pollVideoTask = async (taskId: string): Promise<string> => {
  const pollResult = await pollTask(
    async (): Promise<PollResult> => {
      const resp = await axios.get(joinUrl(getBaseUrl(), `/tasks/${taskId}`), { headers: getHeaders() });
      const data = resp.data;
      const status = String(data?.output?.task_status || "").toUpperCase();

      if (status === "SUCCEEDED") {
        const videoUrl = data?.output?.video_url;
        if (videoUrl) return { completed: true, data: videoUrl };
        return { completed: true, error: "任务成功但未返回 video_url" };
      }
      if (["FAILED", "CANCELED", "UNKNOWN"].includes(status)) {
        return { completed: true, error: data?.output?.message || data?.message || `视频生成失败，状态：${status}` };
      }

      logger(`[HappyHorse 视频] 任务生成中，taskId=${taskId}, status=${status || "PENDING"}`);
      return { completed: false };
    },
    15000,
    20 * 60 * 1000,
  );

  if (pollResult.error) throw new Error(pollResult.error);
  if (!pollResult.data) throw new Error("视频生成失败：轮询未返回 video_url");
  return pollResult.data;
};

const textRequest = (_model: TextModel) => {
  throw new Error("HappyHorse 当前未提供文本模型");
};

const imageRequest = async (_config: ImageConfig, _model: ImageModel): Promise<string> => {
  throw new Error("HappyHorse 当前未提供图片模型");
};

const videoRequest = async (config: VideoConfig, model: VideoModel): Promise<string> => {
  switch (model.modelName) {
    case "happyhorse-1.0-t2v": {
      const taskId = await submitTextToVideo(config, model);
      const videoUrl = await pollVideoTask(taskId);
      return await urlToBase64(videoUrl);
    }
    case "happyhorse-1.0-i2v": {
      const taskId = await submitImageToVideo(config, model);
      const videoUrl = await pollVideoTask(taskId);
      return await urlToBase64(videoUrl);
    }
    case "happyhorse-1.0-r2v": {
      const taskId = await submitReferenceToVideo(config, model);
      const videoUrl = await pollVideoTask(taskId);
      return await urlToBase64(videoUrl);
    }
    case "happyhorse-1.0-video-edit": {
      const taskId = await submitVideoEdit(config, model);
      const videoUrl = await pollVideoTask(taskId);
      return await urlToBase64(videoUrl);
    }
    default:
      throw new Error(`HappyHorse 暂不支持该视频模型：${model.modelName}`);
  }
};

const ttsRequest = async (_config: TTSConfig, _model: TTSModel): Promise<string> => {
  throw new Error("HappyHorse 当前未提供 TTS 模型");
};

const checkForUpdates = async (): Promise<{ hasUpdate: boolean; latestVersion: string; notice: string }> => {
  return { hasUpdate: false, latestVersion: vendor.version, notice: "" };
};

const updateVendor = async (): Promise<string> => {
  return "";
};

exports.vendor = vendor;
exports.textRequest = textRequest;
exports.imageRequest = imageRequest;
exports.videoRequest = videoRequest;
exports.ttsRequest = ttsRequest;
exports.checkForUpdates = checkForUpdates;
exports.updateVendor = updateVendor;

export {};
