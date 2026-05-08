import assert from "node:assert/strict";
import { createStoryboardReplacementImagePath, parseReplacementImageData } from "../src/routes/production/storyboard/replaceImage";

const parsed = parseReplacementImageData("data:image/png;base64,aGVsbG8=");
assert.equal(parsed.ext, "png");
assert.equal(parsed.buffer.toString("utf8"), "hello");

const webp = parseReplacementImageData("data:image/webp;base64,aGVsbG8=");
assert.equal(webp.ext, "webp");

assert.throws(() => parseReplacementImageData("data:image/gif;base64,aGVsbG8="), /不支持的图片类型/);
assert.throws(() => parseReplacementImageData("not-a-data-url"), /图片数据格式错误/);

assert.equal(createStoryboardReplacementImagePath(177, 88, "fixed-id", "jpg"), "/177/assets/88/fixed-id.jpg");

console.log("storyboard replacement image tests passed");
process.exit(0);
