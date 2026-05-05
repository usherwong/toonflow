/**
 * Toonflow AI供应商模板 - Seedream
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
  id: "sd_e5a1c9",
  version: "2.0",
  author: "Toonflow",
  name: "Seedream",
  description: "Tokendance Ark 兼容接口，接入 Seedream 5.0 Lite 图片模型。",
  icon: "",
  inputs: [
    { key: "apiKey", label: "API密钥", type: "password", required: true },
    { key: "baseUrl", label: "请求地址", type: "url", required: true, placeholder: "以v3结束，示例：https://tokendance.space/gateway/ark/v3" },
  ],
  inputValues: {
    apiKey: "",
    baseUrl: "https://tokendance.space/gateway/ark/v3",
  },
  models: [
    {
      name: "Seedream 5.0 Lite",
      modelName: "seedream-5.0-lite",
      type: "image",
      mode: ["text", "singleImage", "multiReference"],
      associationSkills: "支持文生图、单图参考、多图参考",
    },
  ],
};

const getBaseUrl = () => vendor.inputValues.baseUrl.replace(/\/+$/, "");

const getHeaders = () => {
  if (!vendor.inputValues.apiKey) throw new Error("缺少API Key");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${vendor.inputValues.apiKey.replace(/^Bearer\s+/i, "")}`,
  };
};

const resolveImageSize = (size: "1K" | "2K" | "4K", aspectRatio: `${number}:${number}`) => {
  const sizeTable: Record<string, Record<string, string>> = {
    "2K": {
      "1:1": "2048x2048",
      "4:3": "2304x1728",
      "3:4": "1728x2304",
      "16:9": "2848x1600",
      "9:16": "1600x2848",
      "3:2": "2496x1664",
      "2:3": "1664x2496",
      "21:9": "3136x1344",
    },
    "4K": {
      "1:1": "4096x4096",
      "4:3": "4704x3520",
      "3:4": "3520x4704",
      "16:9": "5504x3040",
      "9:16": "3040x5504",
      "3:2": "4992x3328",
      "2:3": "3328x4992",
      "21:9": "6240x2656",
    },
  };
  const effectiveSize = size === "4K" ? "4K" : "2K";
  return sizeTable[effectiveSize][aspectRatio] || effectiveSize;
};

const textRequest = (model: TextModel) => {
  if (!vendor.inputValues.apiKey) throw new Error("缺少API Key");
  const apiKey = vendor.inputValues.apiKey.replace(/^Bearer\s+/i, "");
  return createOpenAI({ baseURL: getBaseUrl(), apiKey }).chat(model.modelName);
};

const normalizeImageRef = async (base64: string): Promise<string> => {
  const dataUrl = base64.startsWith("data:") ? base64 : `data:image/png;base64,${base64}`;
  const bytes = Math.ceil((dataUrl.split(",")[1] || "").length * 3 / 4);
  if (bytes <= 9 * 1024 * 1024) return dataUrl;
  return await zipImage(dataUrl, 9 * 1024 * 1024);
};

const imageRequest = async (config: ImageConfig, model: ImageModel): Promise<string> => {
  const imageRefs = await Promise.all(
    (config.referenceList || [])
      .filter((ref) => ref.type === "image" && ref.base64)
      .map((ref) => normalizeImageRef(ref.base64!)),
  );

  const body: Record<string, any> = {
    model: model.modelName,
    prompt: config.prompt,
    size: resolveImageSize(config.size || "2K", config.aspectRatio || "1:1"),
    response_format: "url",
    output_format: "png",
    watermark: false,
    sequential_image_generation: "disabled",
    stream: false,
  };

  if (imageRefs.length === 1) {
    body.image = imageRefs[0];
  } else if (imageRefs.length > 1) {
    body.image = imageRefs.slice(0, 14);
  }

  logger(`[图片生成] 提交 Seedream 任务，模型: ${model.modelName}, 尺寸: ${body.size}`);
  const resp = await axios.post(`${getBaseUrl()}/images/generations`, body, { headers: getHeaders() });
  const data = resp.data;

  if (data?.error) {
    throw new Error(`图片生成失败：${data.error.message || data.error.code}`);
  }

  const item = data?.data?.[0];
  if (!item) throw new Error("图片生成失败：未返回图片数据");
  if (item.error) throw new Error(`图片生成失败：${item.error.message || item.error.code}`);
  if (item.url) return await urlToBase64(item.url);
  if (item.b64_json) {
    return item.b64_json.startsWith("data:") ? item.b64_json : `data:image/png;base64,${item.b64_json}`;
  }

  throw new Error("图片生成失败：未返回图片 URL 或 base64");
};

const videoRequest = async (config: VideoConfig, model: VideoModel): Promise<string> => {
  return "";
};

const ttsRequest = async (config: TTSConfig, model: TTSModel): Promise<string> => {
  return "";
};

const checkForUpdates = async (): Promise<{ hasUpdate: boolean; latestVersion: string; notice: string }> => {
  return { hasUpdate: false, latestVersion: "2.0", notice: "" };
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
