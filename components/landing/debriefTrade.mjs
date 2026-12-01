// Fictional XAU/USD long. Minute closes are in USD per troy ounce above a reference price.
const positionOunces = 10;
const closes = [
  2, 2.7, 2.1, 3.4, 4.7, 4.1, 5.2, 7.2, 8.7, 7.8, 6.4, 5.2, 6.7, 7.5, 10, 9.2,
  10.1, 11.8, 11.4, 13.5, 12.6, 13.4, 15.8, 14.7, 15.9, 16.8, 16.1, 17.7, 17.1, 18, 17.5,
];
const lastMinute = closes.length - 1;
const startMinute = 9 * 60 + 30;
export const journalTime = minute => {
  const time = startMinute + minute;
  return String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0');
};

const rounded = value => Number(value.toFixed(2));
const trace = closes.map((close, minute) => ({
  x: rounded(3 + 94 * minute / lastMinute),
  y: rounded(83 - close * 3.65),
}));

function eventAt(minute) {
  return { ...trace[minute], minute, time: journalTime(minute) };
}
export const entry = eventAt(8);
export const retest = eventAt(11);
export const exit = eventAt(27);
export const resultUsd = Math.round((closes[exit.minute] - closes[entry.minute]) * positionOunces);
export const axisTicks = [0, 10, 20, lastMinute].map(eventAt);

// A fluid CSS line, fill and motion path all read the same points, including the printed annotations.
const edge = (offset, points = trace) => points.map(({x, y}) => x + '% ' + rounded(y + offset) + '%').join(',');
const line = (points, thickness) => 'polygon(' + edge(-thickness, points) + ',' + edge(thickness, [...points].reverse()) + ')';
const waited = trace.slice(entry.minute, retest.minute + 1);
const notePinX = 11;
export const plotStyle = {
  '--trace-line': line(trace, 0.56),
  '--review-line': line(waited, 0.92),
  '--trace-area': 'polygon(' + edge(0) + ',97% 100%,3% 100%)',
  '--entry-x': entry.x + '%',
  '--wait-width': rounded(retest.x - entry.x) + '%',
  '--retest-x': retest.x + '%',
  '--retest-y': retest.y + '%',
  '--note-pin-x': notePinX + '%',
};

function frames(name, stops) {
  return '@keyframes ' + name + '{' + stops.map(({percent, x, y}) =>
    rounded(percent) + '%{transform:translate(' + x + '%,' + y + '%)}'
  ).join('') + '}';
}
const priceStops = trace.map((point, minute) => ({...point, percent: 100 * minute / lastMinute}));
// In review, the particles carry the selected interval down to the journal note.
const reviewStops = [
  {...entry, percent: 0},
  ...waited.map((p, i) => ({...p, percent: 12 + 31 * i / (waited.length - 1)})),
  {...retest, percent: 51},
  {x: retest.x, y: 88, percent: 62},
  {x: retest.x - 1.5, y: 90, percent: 65},
  {x: notePinX + 2, y: 90, percent: 82},
  {x: notePinX, y: 92, percent: 85},
  {x: notePinX, y: 99, percent: 92},
  {x: notePinX, y: 99, percent: 100},
];
export const travelFrames = frames('debrief-price-travel', priceStops) + frames('debrief-review-travel', reviewStops);
