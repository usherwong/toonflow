import express from "express";
import path from "node:path";
import u from "@/utils";
import { z } from "zod";
import { error } from "@/lib/responseFormat";
import { validateFields } from "@/middleware/middleware";

const router = express.Router();

type DownloadSource =
  | {
      kind: "local";
      path: string;
      url?: string;
    }
  | {
      kind: "remote";
      url: string;
    };

const downloadMimeTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".m4v": "video/mp4",
};

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function getPathname(value: string): string {
  try {
    return new URL(value).pathname;
  } catch {
    return value;
  }
}

function isOssPath(value: string): boolean {
  const pathname = getPathname(value);
  return pathname.startsWith("/oss/") || pathname.startsWith("/smallImage/");
}

function isAliyunOssUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return /\.oss-[^.]+\.aliyuncs\.com$/i.test(url.hostname);
  } catch {
    return false;
  }
}

function normalizeLocalImagePath(value: string): string {
  const pathname = getPathname(value).replace(/^\/oss/, "").replace(/^\/smallImage/, "");
  return u.replaceUrl(pathname);
}

export function resolveDownloadSource(url: string): DownloadSource {
  const value = url.trim();
  if (!value) return { kind: "local", path: "" };

  if (isOssPath(value) || isAliyunOssUrl(value) || !isHttpUrl(value)) {
    return {
      kind: "local",
      path: normalizeLocalImagePath(value),
      ...(isHttpUrl(value) ? { url: value } : {}),
    };
  }

  return { kind: "remote", url: value };
}

export function getDownloadFileName(url: string): string {
  const pathname = getPathname(url);
  const baseName = path.posix.basename(pathname);
  return baseName && baseName !== "/" && baseName !== "." ? baseName : "image";
}

export function getDownloadMimeType(fileName: string, fallback = "application/octet-stream"): string {
  return downloadMimeTypes[path.extname(fileName).toLowerCase()] || fallback;
}

async function fetchRemoteImage(url: string): Promise<{ buffer: Buffer; contentType: string }> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`下载远程图片失败：${response.status}`);
  const arrayBuffer = await response.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType: response.headers.get("content-type") || getDownloadMimeType(url),
  };
}

export default router.post(
  "/",
  validateFields({
    url: z.string(),
  }),
  async (req, res) => {
    const { url } = req.body;
    const source = resolveDownloadSource(url);
    const fileName = getDownloadFileName(source.kind === "local" ? source.path || source.url || url : source.url);

    try {
      let buffer: Buffer;
      let contentType = getDownloadMimeType(fileName);

      if (source.kind === "remote") {
        const remote = await fetchRemoteImage(source.url);
        buffer = remote.buffer;
        contentType = remote.contentType;
      } else {
        try {
          buffer = await u.oss.getFile(source.path);
        } catch (e) {
          if (!source.url) throw e;
          const remote = await fetchRemoteImage(source.url);
          buffer = remote.buffer;
          contentType = remote.contentType;
        }
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
      res.setHeader("Content-Length", buffer.length);
      return res.status(200).send(buffer);
    } catch (e) {
      return res.status(500).send(error(u.error(e).message || "图片下载失败"));
    }
  },
);
