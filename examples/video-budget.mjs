// Offline, flat per-second billing. Each entry is seconds x total attempts.

const [price, ...shots] = process.argv.slice(2);
const rate = Number(price);
function usage() {
  console.error('Usage: node examples/video-budget.mjs <price-per-second> 8x2 8 4');
  process.exit(1);
}
if (!Number.isFinite(rate) || rate <= 0 || !shots.length) usage();
let plannedSeconds = 0, billedSeconds = 0;
for (const shot of shots) {
  const match = /^(\d{1,3})(?:[x×](\d{1,2}))?$/.exec(shot);
  if (!match) usage();
  const seconds = Number(match[1]);
  const attempts = Number(match[2] ?? 1);
  if (seconds < 1 || attempts < 1 || attempts > 20) usage();
  plannedSeconds += seconds;
  billedSeconds += seconds * attempts;
}
const cost = billedSeconds * rate;
if (!Number.isFinite(cost)) usage();
console.log({plannedSeconds, billedSeconds, cost: Number(cost.toFixed(7))});
