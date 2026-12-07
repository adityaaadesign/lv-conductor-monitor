// Arc voltage meter for the node cards (plain SVG, no library).
//
// A thick rounded arc fills from the left end up to the reading, with a soft gradient whose
// colour follows the zone the reading is in (normal / low voltage / no supply). The number sits
// inside the arc. A thin ring just outside the arc marks the zones, and a short tick marks the
// nominal voltage. There is no needle.
//
// Range and zones come from the configuration (GET /api/v1/config), never from fixed numbers
// here:
//   range  : feeder.json gauge_min_v … gauge_max_v
//   zones  : "No supply" below loss_pickup_pu × nominal, "Low voltage" below uv_pickup_pu ×
//            nominal, "Normal" above (detection.json). All of these are placeholders until
//            the hardware team provides the real values.
// Without a valid reading the arc stays empty and shows the status (Stale Data / Offline /
// No Data / Waiting) and "No reading". Missing data is never drawn as 0 V.

const CX = 100;
const CY = 100;
const R = 78;         // the thick arc
const RZ = R + 14;    // the thin zone ring outside it
const H = 124;        // viewBox height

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

// Fraction 0..1 along the arc → point on it (0 = left end, 1 = right end).
function point(frac, r = R) {
  const a = Math.PI * (1 - frac);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

function arc(f0, f1, r = R) {
  const [x0, y0] = point(f0, r);
  const [x1, y1] = point(f1, r);
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

// value: the voltage to show, or null when there is no valid reading.
// statusLabel: the word shown inside the arc when there is no reading.
export function gaugeSvg({ settings, value, label, statusLabel }) {
  const { min, max, nominal, bands } = settings;
  const frac = (v) => (Math.min(max, Math.max(min, v)) - min) / (max - min);
  const has = typeof value === 'number' && Number.isFinite(value);

  // The zone the reading is in: it sets the fill colour and is drawn strong on the zone ring.
  const zoneIndex = has ? bands.findIndex((b, i) => value >= b.from && (value < b.to || i === bands.length - 1)) : -1;
  const zone = zoneIndex >= 0 ? bands[zoneIndex].kind : (has && value < min ? 'nosupply' : 'none');
  const bandPaths = bands.map((b, i) => `<path class="g-band g-${b.kind}${i === zoneIndex ? ' g-on' : ''}" d="${arc(frac(b.from), frac(b.to), RZ)}"/>`).join('');
  let nominalTick = '';
  if (nominal > min && nominal < max) {
    const [x0, y0] = point(frac(nominal), RZ - 4);
    const [x1, y1] = point(frac(nominal), RZ + 5);
    nominalTick = `<line class="g-nominal" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`;
  }
  const id = `gg-${String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  let fill = '';
  let centre;
  let aria;
  if (has) {
    // A measured 0 V is a real reading: it shows as a dot at the start of the arc.
    const f = Math.max(frac(value), 0.002);
    fill = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop class="g-s0" offset="0"/><stop class="g-s1" offset="1"/></linearGradient></defs>`
      + `<path class="g-fill" d="${arc(0, f)}" stroke="url(#${id})"/>`;
    centre = `<text class="g-value" x="${CX}" y="${CY - 8}" text-anchor="middle">${value.toFixed(1)}<tspan class="g-unit" dx="4">V</tspan></text>`;
    aria = `${label}: ${value.toFixed(1)} volts`;
  } else {
    centre = `<text class="g-status" x="${CX}" y="${CY - 30}" text-anchor="middle">${esc(statusLabel)}</text>`
      + `<text class="g-value none" x="${CX}" y="${CY - 8}" text-anchor="middle">No reading</text>`;
    aria = `${label}: no valid reading (${statusLabel})`;
  }
  const [lx] = point(0, R);
  const [rx] = point(1, R);
  return `<svg class="gauge z-${zone}${has ? '' : ' no-reading'}" viewBox="0 -6 200 ${H}" role="img" aria-label="${esc(aria)}">`
    + `${bandPaths}${nominalTick}<path class="g-track" d="${arc(0, 1)}"/>${fill}${centre}`
    + `<text class="g-end" x="${lx.toFixed(1)}" y="${CY + 18}" text-anchor="middle">${fmt(min)}</text>`
    + `<text class="g-end" x="${rx.toFixed(1)}" y="${CY + 18}" text-anchor="middle">${fmt(max)} V</text>`
    + '</svg>';
}

export function gaugeLegend(settings) {
  const item = (b) => {
    const range = b.kind === 'normal' ? `≥ ${fmt(b.from)} V` : `${fmt(b.from)}–${fmt(b.to)} V`;
    return `<span class="g-key"><span class="g-swatch g-${b.kind}"></span>${esc(b.label)} ${range}</span>`;
  };
  return `${settings.bands.map(item).join('')}<span class="g-key"><span class="g-swatch g-nominal-key"></span>Nominal ${fmt(settings.nominal)} V</span>`
    + '<span class="g-note">Meter range and limits come from the configuration (placeholders until calibrated).</span>';
}
