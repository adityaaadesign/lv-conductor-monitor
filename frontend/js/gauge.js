// Voltage meter for the node cards: the reading as a big number over a live area trend of the
// last minute (plain SVG, no library).
//
// The trend shows only readings this page has actually received. It starts empty when the page
// opens and fills as reports arrive. A report without a valid reading leaves a gap: missing data
// is never drawn as 0 V, and nothing is filled in between.
//
// Range and zones come from the configuration (GET /api/v1/config), never from fixed numbers
// here:
//   range  : feeder.json gauge_min_v … gauge_max_v
//   zones  : "No supply" below loss_pickup_pu × nominal, "Low voltage" below uv_pickup_pu ×
//            nominal, "Normal" above (detection.json). All of these are placeholders until
//            the hardware team provides the real values.

export const TREND_WINDOW_MS = 60_000;
const W = 240;    // chart width in viewBox units
const H = 72;     // chart height
const PAD = 4;    // room for the line's stroke at the top and bottom

const fmt = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function gaugeSettings(config) {
  const nominal = config.nominal_voltage_v;
  const min = config.gauge?.min_v ?? 0;
  const max = config.gauge?.max_v ?? config.sensor_full_scale_v;
  const lossV = config.detection.loss_pickup_pu * nominal;
  const lowV = config.detection.uv_pickup_pu * nominal;
  const clip = (v) => Math.min(max, Math.max(min, v));
  const bands = [
    { kind: 'nosupply', label: 'No supply', from: min, to: clip(lossV) },
    { kind: 'low', label: 'Low voltage', from: clip(lossV), to: clip(lowV) },
    { kind: 'normal', label: 'Normal', from: clip(lowV), to: max },
  ].filter((b) => b.to > b.from);
  return { min, max, nominal, lossV, lowV, bands };
}

// Adds one report to a node's history and returns the history to keep.
//   t: report time in ms; v: the valid reading in volts, or null when the report had none.
// The same report seen twice is kept once. Time going backwards (a restarted simulation)
// starts the history again. Reports older than the window are dropped, except the last one
// before it, so the line can enter from the left edge.
export function addReading(history, t, v, windowMs = TREND_WINDOW_MS) {
  if (!Number.isFinite(t)) return history;
  const last = history[history.length - 1];
  let list = history;
  if (last) {
    if (t === last.t) return history;
    if (t < last.t) list = [];
  }
  list = [...list, { t, v: typeof v === 'number' && Number.isFinite(v) ? v : null }];
  const from = t - windowMs;
  const firstInside = list.findIndex((p) => p.t >= from);
  return firstInside > 1 ? list.slice(firstInside - 1) : list;
}

// The zone a reading falls in: 'normal', 'low', 'nosupply', or 'none' without a reading.
export function zoneOf(settings, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'none';
  const { bands, min } = settings;
  if (value < min) return 'nosupply';
  const i = bands.findIndex((b, k) => value >= b.from && (value < b.to || k === bands.length - 1));
  return i >= 0 ? bands[i].kind : 'normal';
}

// value: the current reading, or null when there is no valid reading.
// history: [{ t, v }] from addReading. end: the newest report time on the page (right edge).
export function meterHtml({ settings, history = [], end, value, label, statusLabel }) {
  const { min, max, nominal, lowV } = settings;
  const has = typeof value === 'number' && Number.isFinite(value);
  const zone = zoneOf(settings, value);
  const right = Number.isFinite(end) ? end : (history[history.length - 1]?.t ?? 0);
  const left = right - TREND_WINDOW_MS;
  const x = (t) => (((Math.max(t, left) - left) / TREND_WINDOW_MS) * W).toFixed(1);
  const y = (v) => (PAD + (1 - (Math.min(max, Math.max(min, v)) - min) / (max - min)) * (H - 2 * PAD)).toFixed(1);

  // Unbroken runs of valid readings; a report without one ends the run (a gap, never 0 V).
  const runs = [];
  let run = [];
  for (const p of history) {
    if (p.v === null) { if (run.length) runs.push(run); run = []; } else run.push(p);
  }
  if (run.length) runs.push(run);
  const id = `tr-${String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const shapes = runs.map((r) => {
    if (r.length === 1) return `<circle class="t-dot" cx="${x(r[0].t)}" cy="${y(r[0].v)}" r="2.5"/>`;
    const line = r.map((p, i) => `${i ? 'L' : 'M'}${x(p.t)} ${y(p.v)}`).join(' ');
    const area = `${line} L${x(r[r.length - 1].t)} ${H} L${x(r[0].t)} ${H} Z`;
    return `<path class="t-area" d="${area}" fill="url(#${id})"/><path class="t-line" d="${line}"/>`;
  }).join('');
  const lastPoint = history[history.length - 1];
  const head = has && lastPoint && lastPoint.v !== null ? `<circle class="t-head" cx="${x(lastPoint.t)}" cy="${y(lastPoint.v)}" r="3.5"/>` : '';
  const lowZone = lowV > min && lowV < max ? `<rect class="t-lowzone" x="0" y="${y(lowV)}" width="${W}" height="${(H - Number(y(lowV))).toFixed(1)}"/>` : '';
  const nominalLine = nominal > min && nominal < max ? `<line class="t-nominal" x1="0" y1="${y(nominal)}" x2="${W}" y2="${y(nominal)}"/>` : '';
  const aria = has
    ? `${label}: ${value.toFixed(1)} volts. Trend of the last minute of readings.`
    : `${label}: no valid reading (${statusLabel})`;

  const reading = has
    ? `<div class="reading">${value.toFixed(1)}<span class="unit">V</span></div>`
    : `<div class="reading none">No reading</div>`;
  return `<div class="meter z-${zone}${has ? '' : ' no-reading'}">${reading}`
    + `<svg class="trend" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(aria)}">`
    + `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop class="t-s0" offset="0"/><stop class="t-s1" offset="1"/></linearGradient></defs>`
    + `${lowZone}${nominalLine}${shapes}${head}</svg>`
    + `<div class="t-axis"><span>last 60 s</span><span>${fmt(min)}–${fmt(max)} V</span></div>`
    + '</div>';
}

export function gaugeLegend(settings) {
  const item = (b) => {
    const range = b.kind === 'normal' ? `≥ ${fmt(b.from)} V` : `${fmt(b.from)}–${fmt(b.to)} V`;
    return `<span class="g-key"><span class="g-swatch g-${b.kind}"></span>${esc(b.label)} ${range}</span>`;
  };
  return `${settings.bands.map(item).join('')}<span class="g-key"><span class="g-swatch g-nominal-key"></span>Nominal ${fmt(settings.nominal)} V (dashed line on the node charts)</span>`
    + '<span class="g-note">Chart range and limits come from the configuration (placeholders until calibrated). The node charts show only readings received since this page opened.</span>';
}
