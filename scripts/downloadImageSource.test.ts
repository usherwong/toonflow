import assert from "node:assert/strict";
import { getDownloadFileName, getDownloadMimeType, resolveDownloadSource } from "../src/routes/common/downloadImage";

const ossSource = resolveDownloadSource("https://image-generate-bucket.oss-cn-beijing.aliyuncs.com/smallImage/177/assets/1/demo.jpg?Expires=123");
assert.equal(ossSource.kind, "local");
assert.equal(ossSource.path, "177/assets/1/demo.jpg");

const relativeSource = resolveDownloadSource("/oss/smallImage/177/assets/1/demo.png");
assert.equal(relativeSource.kind, "local");
assert.equal(relativeSource.path, "177/assets/1/demo.png");

const remoteSource = resolveDownloadSource("https://example.com/images/demo.webp?x=1");
assert.equal(remoteSource.kind, "remote");
assert.equal(remoteSource.url, "https://example.com/images/demo.webp?x=1");

assert.equal(getDownloadFileName("https://example.com/images/demo.webp?x=1"), "demo.webp");
assert.equal(getDownloadFileName("/177/assets/1/demo.jpg"), "demo.jpg");
assert.equal(getDownloadFileName(""), "image");
assert.equal(getDownloadMimeType("demo.mp4"), "video/mp4");
assert.equal(getDownloadMimeType("demo.mov"), "video/quicktime");

console.log("download image source tests passed");
process.exit(0);
