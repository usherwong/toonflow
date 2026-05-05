import assert from "node:assert/strict";
import { resolveDerivedAssetImageQuality } from "../src/routes/production/assets/batchGenerateAssetsImage";

assert.equal(resolveDerivedAssetImageQuality("4K"), "2K");
assert.equal(resolveDerivedAssetImageQuality("1K"), "2K");
assert.equal(resolveDerivedAssetImageQuality(""), "2K");
assert.equal(resolveDerivedAssetImageQuality(undefined), "2K");

console.log("derived asset image quality default tests passed");
process.exit(0);
