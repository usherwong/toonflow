import express from "express";
import u from "@/utils";
import { z } from "zod";
import { v4 as uuid } from "uuid";
import { error, success } from "@/lib/responseFormat";
import { validateFields } from "@/middleware/middleware";

const router = express.Router();

const mimeToExt: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function parseReplacementImageData(base64Data: string): { ext: string; buffer: Buffer } {
  const match = base64Data.match(/^data:([^;]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("图片数据格式错误");

  const ext = mimeToExt[match[1]];
  if (!ext) throw new Error("不支持的图片类型");

  return {
    ext,
    buffer: Buffer.from(match[2], "base64"),
  };
}

export function createStoryboardReplacementImagePath(projectId: number, scriptId: number, imageId: string, ext: string): string {
  return `/${projectId}/assets/${scriptId}/${imageId}.${ext}`;
}

export default router.post(
  "/",
  validateFields({
    id: z.number(),
    projectId: z.number(),
    scriptId: z.number(),
    base64Data: z.string(),
  }),
  async (req, res) => {
    try {
      const { id, projectId, scriptId, base64Data } = req.body;
      const storyboard = await u.db("o_storyboard").where({ id, projectId, scriptId }).select("id").first();
      if (!storyboard) return res.status(404).send(error("未找到分镜"));

      const image = parseReplacementImageData(base64Data);
      const savePath = createStoryboardReplacementImagePath(projectId, scriptId, uuid(), image.ext);
      await u.oss.writeFile(savePath, image.buffer);

      await u.db("o_storyboard").where({ id, projectId, scriptId }).update({
        filePath: savePath,
        state: "已完成",
        reason: "",
        flowId: null,
        shouldGenerateImage: 1,
      });

      res.status(200).send(
        success({
          id,
          filePath: savePath,
          src: await u.oss.getSmallImageUrl(savePath),
        }),
      );
    } catch (e) {
      res.status(400).send(error(u.error(e).message));
    }
  },
);
