// The voltage meter (reading + live trend) on the node cards (frontend/js/gauge.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gaugeSettings, meterHtml, gaugeLegend, addReading, zoneOf } from '../../frontend/js/gauge.js';
import { configBody } from '../../server/api/helpers.js';
import { testConfig } from '../helpers.js';

const pageConfig = (overrides) => configBody(testConfig(overrides), { mode: 'live', source: 'LIVE' });
const T0 = 1_700_000_000_000;
const hist = (...vs) => vs.reduce((h, v, i) => addReading(h, T0 + i * 1000, v), []);

test('range and bands come from the configuration', () => {
  const g = gaugeSettings(pageConfig());
  assert.equal(g.min, 0);
  assert.equal(g.max, 300);
  assert.deepEqual(g.bands.map((b) => [b.kind, Math.round(b.from), Math.round(b.to)]),
    [['nosupply', 0, 23], ['low', 23, 207], ['normal', 207, 300]]);

  // A low-voltage demonstration circuit: everything follows the config, nothing assumes 230 V.
  const small = gaugeSettings(pageConfig({ feeder: { nominal_voltage_v: 12, sensor_full_scale_v: 20, gauge_max_v: 15 } }));
  assert.equal(small.max, 15);
  assert.deepEqual(small.bands.map((b) => [b.kind, +b.from.toFixed(1), +b.to.toFixed(1)]),
    [['nosupply', 0, 1.2], ['low', 1.2, 10.8], ['normal', 10.8, 15]]);
  assert.match(meterHtml({ settings: small, value: 12.1, label: 'Node A', statusLabel: 'Online' }), /0\.0–15\.0 V/);
});

test('a valid reading shows the value with its unit and the zone colour', () => {
  const g = gaugeSettings(pageConfig());
  const html = meterHtml({ settings: g, history: hist(229, 229.14), value: 229.14, label: 'Node A', statusLabel: 'Online' });
  assert.match(html, /class="meter z-normal"/);
  assert.match(html, />229\.1<span class="unit">V<\/span>/);
  assert.match(html, /aria-label="Node A: 229\.1 volts\. Trend of the last minute of readings\."/);
  assert.match(html, /class="t-line"/);
  assert.match(html, /class="t-head"/);
  // A measured 0 V is a real reading (no supply) and is shown as such.
  const zero = meterHtml({ settings: g, history: hist(0), value: 0, label: 'Node B', statusLabel: 'Online' });
  assert.match(zero, /class="meter z-nosupply"/);
  assert.match(zero, />0\.0<span class="unit">/);
  assert.match(meterHtml({ settings: g, value: 150, label: 'Node C', statusLabel: 'Online' }), /class="meter z-low"/);
  assert.equal(zoneOf(g, null), 'none');
});

test('no valid reading: no number, "No reading", never 0 V', () => {
  const g = gaugeSettings(pageConfig());
  for (const status of ['Stale Data', 'Offline', 'No Data', 'Waiting']) {
    const html = meterHtml({ settings: g, history: hist(230, null), value: null, label: 'Node C', statusLabel: status });
    assert.match(html, /class="reading none">No reading</);
    assert.doesNotMatch(html, /class="reading">/);
    assert.doesNotMatch(html, /t-head/);
    assert.match(html, /no-reading/);
    assert.match(html, new RegExp(`aria-label="Node C: no valid reading \\(${status}\\)"`));
  }
});

test('a report without a reading leaves a gap in the trend, not a drop to 0 V', () => {
  const g = gaugeSettings(pageConfig());
  const html = meterHtml({ settings: g, history: hist(230, 231, null, 229, 228), value: 228, label: 'Node A', statusLabel: 'Online' });
  assert.equal((html.match(/class="t-line"/g) || []).length, 2, 'two separate runs');
  // A lone reading between gaps is a dot, not a line.
  const lone = meterHtml({ settings: g, history: hist(null, 230, null), value: null, label: 'Node A', statusLabel: 'Stale Data' });
  assert.match(lone, /class="t-dot"/);
  assert.doesNotMatch(lone, /class="t-line"/);
});

test('addReading keeps each report once, restarts when time goes back, trims to the window', () => {
  let h = addReading([], T0, 12);
  assert.equal(addReading(h, T0, 13), h, 'the same report is kept once');
  h = addReading(h, T0 + 1000, 'x');
  assert.equal(h[1].v, null, 'a non-number is stored as a gap');
  assert.deepEqual(addReading(h, T0 - 5000, 11), [{ t: T0 - 5000, v: 11 }], 'time going back restarts');
  let long = [];
  for (let i = 0; i <= 120; i++) long = addReading(long, T0 + i * 1000, 12, 60_000);
  assert.equal(long[0].t, T0 + 59_000, 'one point kept just before the window');
  assert.equal(long.length, 62);
});

test('a reading above the chart range is drawn at the top but shows the real value', () => {
  const g = gaugeSettings(pageConfig({ feeder: { gauge_max_v: 250 } }));
  const html = meterHtml({ settings: g, history: hist(260), value: 260, label: 'Node A', statusLabel: 'Online' });
  assert.match(html, />260\.0<span/);
  assert.match(html, /class="t-head" cx="[\d.]+" cy="4\.0"/);
});

test('legend names the bands and says the limits are configuration placeholders', () => {
  const html = gaugeLegend(gaugeSettings(pageConfig()));
  assert.match(html, /No supply 0\.0–23\.0 V/);
  assert.match(html, /Low voltage 23\.0–207 V/);
  assert.match(html, /Normal ≥ 207 V/);
  assert.match(html, /placeholders/);
});

test('an impossible dial range is refused when the configuration loads', () => {
  assert.throws(() => testConfig({ feeder: { gauge_min_v: 100, gauge_max_v: 50 } }), /gauge_max_v/);
});
