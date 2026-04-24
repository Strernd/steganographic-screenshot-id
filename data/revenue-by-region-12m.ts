const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const revenueByRegion12m = months.map((month, index) => ({
  month,
  northAmerica: 420 + index * 34 + (index % 3) * 16,
  europe: 290 + index * 24 + (index % 4) * 11,
  apac: 240 + index * 28 + (index % 5) * 9,
}));
