# Stego Wire Format

- Snapshot IDs are exactly 8 raw bytes.
- The watermark is exactly 34 physical pixels wide and 1 physical pixel tall.
- Pixel layout is `sentinel + 32 data pixels + sentinel`.
- Each data pixel carries 2 bits: red stores the first bit, green stores the second bit, blue stays neutral.
- Within each byte, bits are encoded most-significant first across 4 consecutive pixels.
- Data-channel offsets are `+3` for bit `1` and `-3` for bit `0`.
- Sentinel pixels use neutral red/green plus `blue +3`.
- Decode thresholds are:
  - red/green `+1..+5` => `1`
  - red/green `-5..-1` => `0`
  - red/green `-1..+1` => neutral-only
  - sentinel blue `+1..+5`
- Scanning looks for sentinel pairs at a fixed 34-pixel watermark width, infers the base color from the sentinels, then decodes the 32 interior pixels.
