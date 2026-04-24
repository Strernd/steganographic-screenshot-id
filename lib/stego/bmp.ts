import { encodeWatermark } from "./fuzzy-encode.ts";
import { type EncodedWatermark, type RgbColor } from "./types.ts";

const BMP_FILE_HEADER_BYTES = 14;
const BMP_INFO_HEADER_BYTES = 40;
const BMP_PIXEL_OFFSET = BMP_FILE_HEADER_BYTES + BMP_INFO_HEADER_BYTES;
const BMP_BITS_PER_PIXEL = 24;

function writeInt32(view: DataView, offset: number, value: number) {
  view.setInt32(offset, value, true);
}

function writeUint32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value, true);
}

function writeUint16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true);
}

export function createBmpBytes(input: {
  width: number;
  height: number;
  pixels: readonly RgbColor[];
}) {
  const { width, height, pixels } = input;

  if (width <= 0 || height <= 0) {
    throw new Error("BMP dimensions must be positive.");
  }

  if (pixels.length !== width * height) {
    throw new Error("BMP pixel count must match width x height.");
  }

  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const pixelArraySize = rowStride * height;
  const fileSize = BMP_PIXEL_OFFSET + pixelArraySize;
  const bytes = new Uint8Array(fileSize);
  const view = new DataView(bytes.buffer);

  bytes[0] = 0x42;
  bytes[1] = 0x4d;
  writeUint32(view, 2, fileSize);
  writeUint32(view, 10, BMP_PIXEL_OFFSET);
  writeUint32(view, 14, BMP_INFO_HEADER_BYTES);
  writeInt32(view, 18, width);
  writeInt32(view, 22, height);
  writeUint16(view, 26, 1);
  writeUint16(view, 28, BMP_BITS_PER_PIXEL);
  writeUint32(view, 34, pixelArraySize);

  for (let row = 0; row < height; row += 1) {
    const sourceRow = height - 1 - row;
    const rowOffset = BMP_PIXEL_OFFSET + row * rowStride;

    for (let column = 0; column < width; column += 1) {
      const pixel = pixels[sourceRow * width + column];
      const pixelOffset = rowOffset + column * 3;

      bytes[pixelOffset] = pixel.b;
      bytes[pixelOffset + 1] = pixel.g;
      bytes[pixelOffset + 2] = pixel.r;
    }
  }

  return bytes;
}

export function bmpBytesToDataUrl(bytes: Uint8Array) {
  const binary = Array.from(bytes, (value) => String.fromCharCode(value)).join("");
  return `data:image/bmp;base64,${btoa(binary)}`;
}

export function createWatermarkBmp(input: {
  idBytes: Uint8Array;
  baseColor: RgbColor;
}): EncodedWatermark & { bmpBytes: Uint8Array; dataUrl: string } {
  const encoded = encodeWatermark(input);
  const bmpBytes = createBmpBytes({
    width: encoded.width,
    height: encoded.height,
    pixels: encoded.pixels,
  });

  return {
    ...encoded,
    bmpBytes,
    dataUrl: bmpBytesToDataUrl(bmpBytes),
  };
}
