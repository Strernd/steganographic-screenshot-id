import assert from "node:assert/strict";
import test from "node:test";

import { decodeWatermarkPixels } from "../../lib/stego/fuzzy-decode.ts";
import { encodeWatermark } from "../../lib/stego/fuzzy-encode.ts";

function clonePixels(
  pixels: ReturnType<typeof encodeWatermark>["pixels"],
) {
  return pixels.map((pixel) => ({ ...pixel }));
}

test("decodeWatermarkPixels round-trips an encoded payload", () => {
  const idBytes = Uint8Array.from([1, 35, 69, 103, 137, 171, 205, 239]);
  const encoded = encodeWatermark({
    idBytes,
    baseColor: { r: 96, g: 104, b: 112 },
  });
  const decoded = decodeWatermarkPixels({
    pixels: encoded.pixels,
    row: 12,
    startX: 24,
    scanMode: "border-first",
  });

  assert.ok(decoded);
  assert.deepEqual(Array.from(decoded.idBytes), Array.from(idBytes));
  assert.equal(decoded.idText, encoded.idText);
  assert.equal(decoded.binary, encoded.binary);
  assert.deepEqual(decoded.baseColor, encoded.baseColor);
  assert.equal(decoded.row, 12);
  assert.equal(decoded.startX, 24);
  assert.equal(decoded.endX, 57);
  assert.equal(decoded.steps.length, 34);
});

test("decodeWatermarkPixels tolerates threshold-safe channel drift", () => {
  const encoded = encodeWatermark({
    idBytes: Uint8Array.from([222, 173, 190, 239, 1, 2, 3, 4]),
    baseColor: { r: 84, g: 132, b: 156 },
  });
  const shifted = clonePixels(encoded.pixels);

  shifted[0].r += 1;
  shifted[0].g -= 1;
  shifted[0].b -= 1;
  shifted[1].r -= 2;
  shifted[1].g += 2;
  shifted[10].r += 2;
  shifted[10].g -= 2;
  shifted[20].b += 1;
  shifted[33].r -= 1;
  shifted[33].g += 1;
  shifted[33].b += 1;

  const decoded = decodeWatermarkPixels({ pixels: shifted });

  assert.ok(decoded);
  assert.equal(decoded.idText, encoded.idText);
  assert.ok(decoded.confidence > 0.6);
});

test("decodeWatermarkPixels rejects ambiguous or invalid candidate pixels", () => {
  const encoded = encodeWatermark({
    idBytes: Uint8Array.from([10, 20, 30, 40, 50, 60, 70, 80]),
    baseColor: { r: 90, g: 100, b: 110 },
  });
  const broken = clonePixels(encoded.pixels);

  broken[5].r = encoded.baseColor.r;
  broken[5].g = encoded.baseColor.g;

  assert.equal(decodeWatermarkPixels({ pixels: broken }), null);
});
