export const webTraffic30d = Array.from({ length: 30 }, (_, index) => {
  const day = String(index + 1).padStart(2, "0");
  const visits = 1480 + index * 26 + (index % 6) * 42 - (index % 4) * 11;
  const signups = 116 + index * 3 + (index % 5) * 7 - (index % 3) * 2;
  const conversions = 34 + Math.floor(index / 3) * 2 + (index % 4);

  return {
    day: `Apr ${day}`,
    visits,
    signups,
    conversions,
  };
});
