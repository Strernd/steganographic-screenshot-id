import assert from "node:assert/strict";
import test from "node:test";

import { createWatermarkBmp } from "../../lib/stego/bmp.ts";

test("createWatermarkBmp writes a deterministic 24-bit BMP", () => {
  const watermark = createWatermarkBmp({
    idBytes: Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7]),
    baseColor: { r: 120, g: 130, b: 140 },
  });

  assert.equal(watermark.bmpBytes.length, 158);
  assert.equal(String.fromCharCode(...watermark.bmpBytes.slice(0, 2)), "BM");
  assert.equal(
    Array.from(watermark.bmpBytes.slice(18, 30)).join(","),
    "34,0,0,0,1,0,0,0,1,0,24,0",
  );
  assert.equal(
    Array.from(watermark.bmpBytes.slice(54, 66)).join(","),
    "143,130,120,140,127,117,140,127,117,140,127,117",
  );
  assert.match(watermark.dataUrl, /^data:image\/bmp;base64,/u);
});
