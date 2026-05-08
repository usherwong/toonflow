import assert from "node:assert/strict";
import { filterAndOrderTracksByStoryboard } from "../src/routes/production/workbench/getGenerateData";

const trackData = [
  { id: 900, duration: 25 },
  { id: 300, duration: 13 },
  { id: 100, duration: 14 },
  { id: 200, duration: 12 },
];

const storyboardList = [
  { trackId: 200, index: 8 },
  { trackId: 100, index: 3 },
  { trackId: 300, index: 0 },
  { trackId: 100, index: 4 },
  { trackId: 200, index: 7 },
];

const result = filterAndOrderTracksByStoryboard(trackData, storyboardList);

assert.deepEqual(
  result.map((track) => track.id),
  [300, 100, 200],
);
assert.equal(result.some((track) => track.id === 900), false);

console.log("workbench track ordering tests passed");
process.exit(0);
