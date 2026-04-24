import assert from "node:assert/strict";
import test from "node:test";

import { bytesToBitPairs } from "../../lib/stego/bytes.ts";
import { encodeWatermark } from "../../lib/stego/fuzzy-encode.ts";

test("encodeWatermark uses sentinel pixels and msb-first bit pairs", () => {
  const idBytes = Uint8Array.from([0b10110001, 0xff, 0x00, 0x55, 0xaa, 0x12, 0x34, 0x56]);
  const encoded = encodeWatermark({
    idBytes,
    baseColor: { r: 120, g: 130, b: 140 },
  });

  assert.equal(encoded.width, 34);
  assert.equal(encoded.height, 1);
  assert.equal(encoded.pixels.length, 34);
  assert.deepEqual(encoded.pixels[0], { r: 120, g: 130, b: 143 });
  assert.deepEqual(encoded.pixels[33], { r: 120, g: 130, b: 143 });
  assert.deepEqual(encoded.bitPairs.slice(0, 4), ["10", "11", "00", "01"]);
  assert.deepEqual(encoded.bitPairs, bytesToBitPairs(idBytes));
  assert.deepEqual(encoded.pixels[1], { r: 123, g: 127, b: 140 });
  assert.deepEqual(encoded.pixels[2], { r: 123, g: 133, b: 140 });
  assert.deepEqual(encoded.pixels[3], { r: 117, g: 127, b: 140 });
  assert.deepEqual(encoded.pixels[4], { r: 117, g: 133, b: 140 });
});
