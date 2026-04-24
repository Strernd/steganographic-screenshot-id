# Steganographic Chart Demo

A small Next.js demo that encodes a chart snapshot ID into a 1-pixel border watermark and restores the original chart metadata from a screenshot.

The implementation is inspired by Datadog's article, [Steganography at Scale](https://www.datadoghq.com/blog/engineering/steganography-at-scale/). This repo is a reference demo, not an exact copy of Datadog's production system.

## What It Shows

- Generate a deterministic chart from local sample datasets.
- Queue snapshot metadata through a browser worker.
- Encode an 8-byte snapshot ID into a 34-pixel-wide, 1-physical-pixel BMP watermark.
- Place that watermark in the chart border.
- Paste or upload a screenshot and recover the stored chart metadata.
- Compare `border-first` and `full-image` scan modes and inspect decode diagnostics.

## Demo Flow

1. Open the `Encode` tab and configure a chart.
2. Wait for a snapshot ID to be generated.
3. Take a screenshot of the chart.
4. Open the `Restore` tab and paste or upload the screenshot.
5. Inspect the restored chart, metadata, and scan diagnostics.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

This demo is intended to run locally. Snapshot storage is in-memory, so restore works within the same running process and is not suitable for serverless or multi-instance deployment as-is.

Useful commands:

```bash
npm run lint
npm run typecheck
npm run test:stego
```

## Project Structure

- `app/`: Next.js app shell and API routes.
- `components/`: UI and demo components.
- `data/`: Deterministic sample chart datasets.
- `lib/stego/`: watermark encoding, decoding, scanning, and snapshot storage.
- `workers/`: browser worker for snapshot queueing and BMP generation.
- `tests/stego/`: focused tests for watermark encoding and scanning.

## Limitations

- Snapshot storage is in-memory and ephemeral.
- The restore flow is designed for local/demo use. It works when you run the app locally in a single process, but it is not suitable for serverless or multi-instance production as-is.
- Recovery is intentionally fuzzy and screenshot-dependent. Matching IDs across scan modes is a strong signal, but not a formal proof.
- The watermark format is optimized for subtlety, not maximum redundancy.
- Best results come from native screenshots. Resampled, resized, or heavily recompressed images can distort the 1-physical-pixel watermark and reduce decode confidence. Cropping is fine as long as the border watermark remains in-frame and is not rescaled.

## License

MIT
