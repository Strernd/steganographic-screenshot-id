import assert from "node:assert/strict";
import test from "node:test";

import { encodeWatermark } from "../../lib/stego/fuzzy-encode.ts";
import { scanImageForWatermark } from "../../lib/stego/scan.ts";

function createImage(width: number, height: number, fill: number[]) {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let index = 0; index < width * height; index += 1) {
    const offset = index * 4;
    data[offset] = fill[0] ?? 0;
    data[offset + 1] = fill[1] ?? 0;
    data[offset + 2] = fill[2] ?? 0;
    data[offset + 3] = 255;
  }

  return { width, height, data };
}

function writePixels(
  image: ReturnType<typeof createImage>,
  x: number,
  y: number,
  pixels: ReturnType<typeof encodeWatermark>["pixels"],
) {
  for (let index = 0; index < pixels.length; index += 1) {
    const offset = (y * image.width + x + index) * 4;
    const pixel = pixels[index];

    image.data[offset] = pixel.r;
    image.data[offset + 1] = pixel.g;
    image.data[offset + 2] = pixel.b;
    image.data[offset + 3] = 255;
  }
}

test("scanImageForWatermark finds an embedded watermark and reports diagnostics", () => {
  const image = createImage(96, 18, [244, 244, 244]);
  const watermark = encodeWatermark({
    idBytes: Uint8Array.from([200, 201, 202, 203, 204, 205, 206, 207]),
    baseColor: { r: 244, g: 244, b: 244 },
  });

  writePixels(image, 17, 11, watermark.pixels);

  const result = scanImageForWatermark({
    imageData: image,
    scanMode: "full-image",
  });

  assert.ok(result.match);
  assert.equal(result.match.row, 11);
  assert.equal(result.match.startX, 17);
  assert.equal(result.match.idText, watermark.idText);
  assert.ok(result.diagnostics.sentinelCandidates >= 1);
  assert.ok(result.diagnostics.candidatesChecked >= 1);
  assert.deepEqual(result.diagnostics.uniqueMatchIds, [watermark.idText]);
});

test("scanImageForWatermark avoids false positives on deterministic noise", () => {
  const image = createImage(80, 20, [20, 30, 40]);

  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const offset = (y * image.width + x) * 4;
      image.data[offset] = (x * 13 + y * 7) % 256;
      image.data[offset + 1] = (x * 5 + y * 11) % 256;
      image.data[offset + 2] = (x * 17 + y * 3) % 256;
    }
  }

  const result = scanImageForWatermark({ imageData: image });

  assert.equal(result.match, null);
  assert.equal(result.diagnostics.matches, 0);
});

test("border-first and full-image scans agree on the same border watermark", () => {
  const image = createImage(160, 80, [232, 234, 238]);
  const watermark = encodeWatermark({
    idBytes: Uint8Array.from([11, 22, 33, 44, 55, 66, 77, 88]),
    baseColor: { r: 232, g: 234, b: 238 },
  });

  writePixels(image, 41, 78, watermark.pixels);

  const borderFirst = scanImageForWatermark({
    imageData: image,
    scanMode: "border-first",
  });
  const fullImage = scanImageForWatermark({
    imageData: image,
    scanMode: "full-image",
  });

  assert.ok(borderFirst.match);
  assert.ok(fullImage.match);
  assert.equal(borderFirst.match.idText, watermark.idText);
  assert.equal(fullImage.match.idText, watermark.idText);
  assert.equal(borderFirst.match.row, 78);
  assert.equal(fullImage.match.row, 78);
  assert.ok((borderFirst.match.confidence ?? 0) > 0.9);
  assert.ok(
    borderFirst.diagnostics.rowsScanned < fullImage.diagnostics.rowsScanned,
  );
});
