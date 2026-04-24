const slots = [
  "Mon 00",
  "Mon 12",
  "Tue 00",
  "Tue 12",
  "Wed 00",
  "Wed 12",
  "Thu 00",
  "Thu 12",
  "Fri 00",
  "Fri 12",
  "Sat 00",
  "Sat 12",
  "Sun 00",
  "Sun 12",
];

export const cpuMemory7d = slots.map((slot, index) => ({
  slot,
  cpu: 42 + (index % 4) * 8 + Math.floor(index / 3) * 2,
  memory: 58 + (index % 5) * 6 + Math.floor(index / 4) * 3,
}));
