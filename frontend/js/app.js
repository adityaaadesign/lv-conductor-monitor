// The dashboard: one page in two parts.
//
// Top (light):   title · demo scenarios (DEMO only) · the big status word · switch command and
//                feedback cards · a grid of cards: fault location, one card per node, active
//                events, controller.
// Band (black):  feeder diagram · recent events as tiles · all events · details panels.
//
// The page skeleton (every card shell, every <details> panel) is built ONCE. Live updates only
// replace the contents inside, so an opened panel never snaps shut and a focused button keeps
// its focus. Event panels inside lists remember their open state in `openPanels`.
// Each card's round black arrow opens the details panel that explains it.
// All wording comes from shared/simple.js.

import {
  DISPLAY_STATUS, NODE_DISPLAY, EVENT_SIMPLE, checkPasses, nodeCheckingText, connectionState,
  summarySentence, readingStatus, supplyText, locationView, shutdownView,
} from '/shared/simple.js';
import { REASON_TEXT } from '/shared/labels.js';
import { getJson, postJson, csvUrl, useLocalBackend, LOCAL_CSV_HREF } from './api.js';
import { createStore, connectLive } from './store.js';
import { esc, fmtTime, fmtDateTime, fmtDuration, fmtV } from './format.js';
import { feederDiagram, diagramLegend } from './diagram.js';
import { gaugeSettings, meterHtml, gaugeLegend, addReading, TREND_WINDOW_MS } from './gauge.js';
import { loadDemoEngine } from './demo-engine.js';
import { mountGradientASCII } from './gradient-ascii.js';

// Page background: the moving gradient of characters, in the site's peach and blue-grey,
// drawn as a light wash. Decoration only. Without WebGL 2 the CSS gradient stays instead.
try {
  mountGradientASCII(document.getElementById('bg-ascii'), {
    lightMode: true,
    shape: 'horizon',
    colors: ['#7f97c4', '#b3c3e2', '#ff9f6b', '#ffcaa8'],
    characters: ' .:-=+x*#',
    cellSize: 16,
    density: 0.75,
    glyphOpacity: 0.8,
    gradientOpacity: 0.85,
    glow: 0.15,
    flicker: 0.3,
    flow: 1.3,
    speed: 1.8,
    grain: 0.05,
    clickEffect: 'wave',
  });
} catch { /* decoration only: keep the CSS background */ }

const store = createStore();
const main = document.getElementById('main');
let buttons = [];               // demo scenarios that have a button
let events = [];                // recent meaningful events (newest first)
const eventDetails = new Map(); // event_id -> loaded detail (timeline + snapshot)
const openPanels = new Set();   // data-key of event panels that are open
let actionError = '';
let starting = false;           // a scenario request is on its way
const trends = new Map();     // node_id -> readings received since this page opened
let pickTouched = false;        // the user chose a scenario in the menu but has not run it yet
let vertical = false;           // diagram orientation (vertical on narrow screens)

const isDemo = () => store.config.mode === 'sim';
const pill = (text, tone) => `<span class="pill tone-${tone}">${esc(text)}</span>`;
const nodeName = (id) => store.topology.nodes.find((n) => n.node_id === id)?.label ?? id;
const SEVERITY = { CRITICAL: ['Critical', 'red'], WARNING: ['Warning', 'amber'], INFO: ['Info', 'grey'] };
const fromTestSender = (s) => (s.controllers ?? []).some((c) => c.online && String(c.firmware_version ?? '').startsWith('test-sender'));
const alarm = (tone) => tone === 'red' || tone === 'amber';

// Line icons for the round badges (24 px grid, stroke only).
const ICON = {
  pin: '<path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  command: '<path d="M4 17h4l7-10h5"/><path d="M15 17h5"/>',
  feedback: '<path d="M4 12.5l5 5L20 6.5"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r=".6"/><circle cx="4" cy="12" r=".6"/><circle cx="4" cy="18" r=".6"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 2v4M14 2v4M10 18v4M14 18v4M2 10h4M2 14h4M18 10h4M18 14h4"/>',
  arrow: '<path d="M7 17L17 7M9 7h8v8"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
const badge = (inner) => `<span class="badge" aria-hidden="true">${inner}</span>`;
const goBtn = (key, what) => `<button type="button" class="go" data-open="${key}" aria-label="Show ${esc(what)}" title="Show ${esc(what)}">${svg('arrow')}</button>`;
const cardTop = (icon, name, key, what) => `<div class="card-top">${badge(icon)}<h3 class="name">${esc(name)}</h3>${goBtn(key, what)}</div>`;

// Replace an element's content only if it changed (keeps focus and scroll stable).
const lastHtml = {};
function put(id, html) {
  if (lastHtml[id] === html) return;
  lastHtml[id] = html;
  const el = document.getElementById(id);
  if (!el) return;
  // A redrawn list must not drop the keyboard focus.
  const focusKey = el.contains(document.activeElement) ? document.activeElement.closest('details[data-key]')?.dataset.key : null;
  el.innerHTML = html;
  if (focusKey) el.querySelector(`details[data-key="${focusKey}"] > summary`)?.focus({ preventScroll: true });
}
function setText(id, text) {
  const el = document.getElementById(id);
  if (el && el.textContent !== text) el.textContent = text;
}
function setTone(id, base, tone) {
  const el = document.getElementById(id);
  const cls = `${base} tone-${tone}`;
  if (el && el.className !== cls) el.className = cls;
}

// ---- B. Status ---------------------------------------------------------------------------------
function renderStatus(s) {
  const d = DISPLAY_STATUS[s.display_status];
  setTone('status-card', 'status', d.tone);
  put('p-status', `<div class="word">${esc(d.label)}</div><p class="why-line">${esc(summarySentence(s))}</p>`);
  const title = `${d.label} | Line Break Monitor`;
  if (document.title !== title) document.title = title;
  const fault = ['FAULT_SUSPECTED', 'ISOLATION_PENDING', 'ISOLATED'].includes(s.display_status);
  const why = fault ? 'Why was this fault detected?' : 'Why this status?';
  setText('why-summary', why);
  setText('why-link', why);
  const readings = s.nodes.map((n) => {
    const v = n.display_state === 'NO_DATA' ? 'no valid reading' : `${fmtV(n.last_valid_voltage_rms, 1)} V`;
    return `<li>${esc(n.label)}: ${esc(v)}, ${esc(NODE_DISPLAY[n.display_state].label.toLowerCase())}</li>`;
  }).join('');
  put('d-why', `<ul>${s.explanation.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
    <div class="muted small" style="margin-top:8px">Node readings used:</div><ul>${readings}</ul>
    <div class="muted small">Limits used: low voltage below ${fmtV(store.config.detection.uv_pickup_pu * store.config.nominal_voltage_v, 1)} V for ${store.config.detection.uv_persistence_ms / 1000} s; no supply below ${fmtV(store.config.detection.loss_pickup_pu * store.config.nominal_voltage_v, 1)} V for ${store.config.detection.loss_persistence_ms / 1000} s (starting values, not yet validated on hardware).</div>`);
}

// ---- E. Isolation status ---------------------------------------------------------------------------
function renderIsolation(s) {
  const v = shutdownView(s);
  // Two steps, one row each: did the controller command the switch to open, and did the
  // switch itself confirm that it opened?
  const step = (n, name, hint, x) => `<div class="step"><dt><span class="n">${n}</span><span><b>${name}</b><span class="hint">${hint}</span></span></dt>
    <dd class="${alarm(x.tone) ? `alarm tone-${x.tone}` : ''}">${esc(x.text)}</dd></div>`;
  put('p-iso', step(1, 'Commanded', 'Controller told the switch to open', v.command)
    + step(2, 'Confirmed', 'Switch reported back that it opened', v.feedback));
  setText('p-iso-note', `${isDemo() ? 'Simulated switch. ' : ''}The line counts as off only after step 2. This page cannot operate the switch.`);
  const iso = s.isolation ?? {};
  const rows = [
    ['Command', `${v.command.text}. ${v.command.detail}`],
    ['Command issued at', s.isolation_command_state === 'COMMANDED' && iso.commanded_at ? fmtTime(iso.commanded_at) : 'Not issued'],
    ['Switch feedback', `${v.feedback.text}. ${v.feedback.detail}`],
    ['Feedback signal received', iso.raw_feedback ?? 'None'],
    ['Confirmation must arrive within', `${store.config.detection.isolation_feedback_timeout_ms / 1000} s (starting value)`],
    ['Controller trip reason', iso.trip_reason ?? 'None reported'],
    ['Switch', isDemo() ? 'Simulated switch (demo)' : 'Real switch, as reported by the controller'],
  ];
  put('d-iso', `<div class="table-wrap"><table>${rows.map(([k, x]) => `<tr><th>${esc(k)}</th><td>${esc(x)}</td></tr>`).join('')}</table></div>
    <p class="small">The protection controller decides on its own to open the switch; this software only reports what it says. "Confirmed open" needs a feedback signal from the switch itself.</p>`);
}

// ---- C. Feeder diagram, fault location, node cards, controller ------------------------------------------
function renderFeeder(s) {
  put('p-diagram', feederDiagram(store.topology, s, vertical));

  const loc = locationView(s);
  const tone = { ESTIMATE: 'red', UNCERTAIN: 'amber', NONE: 'green' }[loc.certainty];
  const caution = loc.certainty === 'NONE' ? '' : ' This is an estimate from voltage readings, not proof of a physical break.';
  setTone('loc-card', 'card feature', tone);
  put('p-location', `<div class="value">${esc(loc.headline)}${loc.certainty === 'ESTIMATE' ? ' <span class="tag">Estimate</span>' : ''}</div>
    ${loc.short || caution ? `<div class="sub">${esc(loc.short)}${esc(caution)}</div>` : ''}`);
  put('d-section', `<p>${esc(loc.reason)}</p>
    ${loc.observations.length ? `<div class="muted small">What each node showed:</div><ul>${loc.observations.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
    <div class="muted small" style="margin-top:8px">How it works and its limits:</div>
    <ul>
      <li>If a node has supply and the next node does not, the interruption is estimated to be between them.</li>
      <li>If no node has supply, a source outage and a fault before Node A look the same, so no section is named.</li>
      <li>If a node in between has no valid reading, the location is uncertain.</li>
      <li>The exact spot inside a section cannot be found, and a broken wire, open switch, blown fuse or loose joint look the same.</li>
    </ul>`);

  const dial = gaugeSettings(store.config);
  // Each node card charts only readings this page has actually received (one point per report).
  s.nodes.forEach((n, i) => {
    const t = Date.parse(n.last_message_at);
    if (!Number.isFinite(t)) return;
    const key = n.node_id ?? i;
    if (!trends.has(key)) trends.set(key, []);
    trends.set(key, addReading(trends.get(key), t,
      n.display_state === 'NO_DATA' ? null : n.last_valid_voltage_rms, TREND_WINDOW_MS));
  });
  const trendEnd = Math.max(0, ...[...trends.values()].map((h) => (h.length ? h[h.length - 1].t : 0)));
  const trendOf = (n, i) => trends.get(n.node_id ?? i) || [];
  s.nodes.forEach((n, i) => {
    // Without a valid reading the card shows the connection state (Stale Data / Offline /
    // No Data / Waiting) instead of an electrical status: never 0 V, and the dial has no needle.
    const conn = connectionState(n);
    const d = n.display_state === 'NO_DATA' ? conn : NODE_DISPLAY[n.display_state];
    const value = n.display_state === 'NO_DATA' ? null : n.last_valid_voltage_rms;
    const lastValid = n.last_valid_at ? `last valid ${fmtTime(n.last_valid_at)}` : 'no valid report yet';
    let hint = '';
    if (n.isolation_effect === 'CONFIRMED') hint = 'Switched off by the confirmed shutdown';
    else if (n.isolation_effect === 'UNCONFIRMED') {
      hint = n.display_state === 'NO_SUPPLY'
        ? 'No supply measured, but the switch has not confirmed it opened'
        : 'Shutdown commanded but not confirmed. The line may still be live.';
    }
    else if (n.display_state === 'CHECKING') hint = nodeCheckingText(n);
    else if (n.display_state === 'NO_DATA') hint = 'Not counted as 0 V';
    const flag = n.isolation_effect === 'UNCONFIRMED' ? ' flag' : '';
    put(`p-node-pill-${i}`, pill(d.label, d.tone));
    put(`p-node-${i}`, `<div class="volts">${meterHtml({ settings: dial, history: trendOf(n, i), end: trendEnd, value, label: n.label, statusLabel: conn.label })}</div>
      <div class="hint${flag}">${esc(hint || `${conn.label}, ${lastValid}`)}</div>`);
  });
  put('p-gauge-legend', gaugeLegend(dial));

  const source = isDemo() ? 'Simulated by the software' : fromTestSender(s) ? 'Software test sender (not real hardware)' : 'Real device';
  const ctrls = s.controllers ?? [];
  const online = ctrls.some((c) => c.online);
  const lastReport = ctrls.map((c) => c.last_message_at).filter(Boolean).sort().pop();
  setTone('p-ctrl-dot', 'dot', ctrls.length ? (online ? 'green' : 'amber') : 'grey');
  setText('p-ctrl', `${ctrls.length ? (online ? 'Reporting' : 'Not reporting') : 'None configured'}. ${source}${lastReport ? `, last report ${fmtTime(lastReport)}` : ''}${s.storage?.ok === false ? '. Database problem' : ''}`);

  const nodeRows = s.nodes.map((n) => `<tr><td>${esc(n.label)} <span class="muted">${esc(n.node_id)}</span></td>
    <td>${esc(readingStatus(n).label)}</td><td>${esc(supplyText(n))}</td>
    <td class="num">${n.last_valid_voltage_rms === null ? 'None' : `${fmtV(n.last_valid_voltage_rms, 1)} V`}</td>
    <td class="num">${n.last_message_at ? fmtTime(n.last_message_at) : 'None'}</td><td>${esc(n.sensor_status ?? 'Not reported')}</td></tr>`).join('');
  const ctrl = ctrls.map((c) => `${esc(c.controller_id)}: ${c.online ? 'reporting' : 'not reporting'}, last report ${c.last_message_at ? fmtTime(c.last_message_at) : 'never'}`).join('; ');
  put('d-tech', `<div class="table-wrap"><table>
      <tr><th>Node</th><th>Reading</th><th>Supply</th><th>Last valid</th><th>Last update</th><th>Sensor</th></tr>${nodeRows}</table></div>
    <table style="margin-top:8px">
      <tr><th>Data source</th><td>${esc(source)}</td></tr>
      <tr><th>Controller</th><td>${ctrl || 'None configured'}</td></tr>
      <tr><th>Database</th><td>${s.storage?.ok === false ? `Problem: ${esc(s.storage.last_error)}` : 'Saving normally'}</td></tr>
      <tr><th>Internal state</th><td>${esc(s.status)} since ${fmtTime(s.condition_since)}; location result ${esc(s.frozen_localization_status ?? s.localization_status)}${s.localization_status === 'FROZEN' ? ' (held from before the shutdown)' : ''}</td></tr>
    </table>`);
}

// ---- F. Events -------------------------------------------------------------------------------------------
const TIMELINE_TEXT = {
  DETECTED: 'Fault detected', ESCALATED_FROM_UNDERVOLTAGE: 'Low voltage turned into loss of supply',
  LOCALIZATION_UPDATED: 'Location estimate updated', ISOLATION_REQUESTED: 'Controller commanded the switch to open',
  ISOLATION_REQUESTED_AGAIN: 'Controller commanded the switch to open again', ISOLATION_CONFIRMED: 'Switch feedback confirmed OPEN',
  ISOLATION_FEEDBACK_TIMEOUT: 'No confirmation from the switch in time', ISOLATION_FEEDBACK_CONTRADICTORY: 'Switch feedback disagreed with the command',
  MONITORING_LOST: 'Readings stopped arriving', MONITORING_RESUMED: 'Readings resumed', CLOSED: 'Event ended',
  RESTORATION_REQUESTED: 'Reset requested at the controller', RECLOSE_REPORTED: 'Controller released the switch',
  SUPPLY_RETURN_DETECTED: 'Supply returned', RECOVERY_UNSTABLE: 'Supply dropped again', RESTORATION_FAILED: 'Supply did not return',
  RECOVERY_STABLE: 'Supply steady again',
};

function shutdownResult(e) {
  if (!e.event_type.includes('INTERRUPTION')) return '';
  if (!e.isolation_requested) return 'no shutdown command';
  if (e.isolation_confirmed === 'CONFIRMED') return 'shutdown confirmed open';
  if (e.isolation_confirmed === 'NO_FEEDBACK_FITTED') return 'shutdown commanded, feedback unavailable';
  return 'shutdown commanded, not confirmed';
}

function eventDetailHtml(id) {
  const d = eventDetails.get(id);
  if (!d) return '<div class="small">Loading…</div>';
  if (d.error) return `<div class="error">${esc(d.error)}</div>`;
  const snap = Object.entries(d.measurement_snapshot ?? {}).map(([nid, x]) => `<tr><td>${esc(nodeName(nid))}</td>
    <td class="num">${x.voltage_rms === null || x.voltage_rms === undefined ? 'no valid reading' : `${fmtV(x.voltage_rms, 1)} V`}</td></tr>`).join('');
  return `<table>
      <tr><th>Started</th><td>${fmtDateTime(d.start_timestamp)}</td></tr>
      <tr><th>Ended</th><td>${d.end_timestamp ? `${fmtDateTime(d.end_timestamp)}${d.end_reason === 'DEMO_RESET' ? ' (demo reset)' : ''}` : 'still active'}</td></tr>
      <tr><th>Duration</th><td>${d.duration_ms === null || d.duration_ms === undefined ? 'Still running' : fmtDuration(d.duration_ms)}</td></tr>
      ${d.affected_section ? `<tr><th>Estimated section</th><td>${esc(d.affected_section)}</td></tr>` : ''}
      ${shutdownResult(d) ? `<tr><th>Shutdown</th><td>${esc(shutdownResult(d))}</td></tr>` : ''}
      <tr><th>Why</th><td>${(d.detection_reason ?? []).map((r) => esc(REASON_TEXT[r] ?? r)).join('; ') || 'Not recorded'}</td></tr>
    </table>
    ${snap ? `<div class="small" style="margin-top:6px">Readings saved when it was detected:</div><table>${snap}</table>` : ''}
    ${d.timeline?.length ? `<div class="small" style="margin-top:6px">Timeline:</div><ul>${d.timeline.map((t) => `<li><span class="num">${fmtTime(t.timestamp)}</span>&nbsp; ${esc(TIMELINE_TEXT[t.kind] ?? t.kind)}</li>`).join('')}</ul>` : ''}`;
}

function eventParts(e) {
  const [sevText, sevTone] = SEVERITY[e.severity] ?? [e.severity, 'grey'];
  const where = e.affected_section ? `Section ${e.affected_section}` : (e.node_ids ?? []).map(nodeName).join(', ');
  const extra = [where, shutdownResult(e), sevText.toLowerCase(), e.source === 'SIMULATED' ? 'simulated' : ''].filter(Boolean).join(', ');
  return { sevTone, extra, title: EVENT_SIMPLE[e.event_type] ?? e.event_type };
}

// A recent event as a gradient tile (the three newest).
function eventTile(e) {
  const key = `ev-main-${e.event_id}`;
  const { sevTone, extra, title } = eventParts(e);
  return `<li class="tile tone-${sevTone}"><details data-key="${key}" data-event="${e.event_id}"${openPanels.has(key) ? ' open' : ''}>
    <summary><span class="t-row"><span class="t">${fmtTime(e.start_timestamp)}</span><span class="state">${e.status === 'OPEN' ? 'Active' : 'Ended'}</span></span>
      <span class="title">${esc(title)}</span><span class="where">${esc(extra)}</span><span class="more">Details</span></summary>
    <div class="dbody">${eventDetailHtml(e.event_id)}</div></details></li>`;
}

// An event as a row of the full list.
function eventItem(e) {
  const key = `ev-all-${e.event_id}`;
  const { sevTone, extra, title } = eventParts(e);
  const state = e.status === 'OPEN' ? pill('Active', sevTone === 'grey' ? 'amber' : sevTone) : pill('Ended', 'grey');
  return `<li><details class="ev" data-key="${key}" data-event="${e.event_id}"${openPanels.has(key) ? ' open' : ''}>
    <summary><span class="t">${fmtTime(e.start_timestamp)}</span>
      <span><span class="title">${esc(title)}</span><span class="where">${esc(extra)}</span></span>${state}</summary>
    <div class="dbody">${eventDetailHtml(e.event_id)}</div></details></li>`;
}

function renderEvents() {
  put('p-events', events.length ? events.slice(0, 3).map(eventTile).join('') : `<li class="empty">No fault events yet.${isDemo() ? ' Run a scenario above to create one.' : ''}</li>`);
  const active = events.filter((e) => e.status === 'OPEN').length;
  const total = `${events.length}${events.length === 50 ? '+' : ''}`;
  setText('p-ev-chip', total);
  setTone('p-count-dot', 'dot', active ? 'red' : 'grey');
  setText('p-count', `${active} open, ${total} in the history`);
  setText('allev-summary', `View all events (${total})`);
  put('d-allev', events.length
    ? `<ul class="events">${events.map(eventItem).join('')}</ul>
       <p class="small">Saved in the database, so the list survives refreshes and restarts. <a class="link" href="${csvUrl()}" download>Download all as CSV</a></p>`
    : '<p class="empty">No fault events yet.</p>');
}

async function loadEventDetail(id) {
  try {
    eventDetails.set(id, await getJson(`/events/${id}`));
  } catch (err) {
    eventDetails.set(id, { error: `Could not load details: ${err.message}` });
  }
  renderEvents();
}

async function loadEvents() {
  try {
    events = (await getJson('/events', { limit: 50, exclude_info: 1 })).items;
  } catch {
    return;   // keep the previous list; the connection notice explains the problem
  }
  // Refresh details of any event panel that is open (its timeline may have grown).
  for (const key of openPanels) {
    const id = Number(key.split('-').pop());
    if (id) loadEventDetail(id);
  }
  renderEvents();
}

// ---- G. Demo testing ------------------------------------------------------------------------------------
function demoTabs() {
  if (!isDemo()) return '';
  return `<div class="scenarios">
    <label class="eyebrow" for="scenario-pick">Try a scenario</label>
    <div class="picker">
      <div class="select"><select id="scenario-pick" aria-describedby="p-does">${buttons.map((b) => `<option value="${esc(b.id)}">${esc(b.button.label)}</option>`).join('')}</select></div>
      <button type="button" class="run-btn" id="run-btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>Run</button>
    </div>
    <p class="does" id="p-does"></p>
    <div class="run" id="p-run"></div>
    <div class="scenario-help">
      <details data-key="expected"><summary>What should happen</summary><div class="dbody" id="d-expected"></div></details>
    </div>
  </div>`;
}

// One line under the menu: what the chosen scenario does and how long it takes.
function renderDoes() {
  const pick = document.getElementById('scenario-pick');
  const b = buttons.find((x) => x.id === pick?.value);
  setText('p-does', b ? `${b.button.does} ${b.button.wait}` : '');
}

function renderDemo(s) {
  const running = s.simulation?.running ? s.simulation.scenario_id : null;
  // The menu shows the running scenario until the user picks another one.
  const pick = document.getElementById('scenario-pick');
  if (pick && running && !pickTouched && pick.value !== running && document.activeElement !== pick) pick.value = running;
  renderDoes();
  const active = buttons.find((b) => b.id === running);
  let run = actionError ? `<div class="error">${esc(actionError)}</div>` : '';
  let expected = '<p class="small">Choose a scenario and press Run.</p>';
  if (active) {
    const checks = active.button.checks.map((c) => ({ ...c, ok: checkPasses(c, s) }));
    const passed = checks.filter((c) => c.ok).length;
    const secs = Math.floor((s.simulation.elapsed_ms ?? 0) / 1000);
    run += `<b>${esc(active.button.label)}</b> running for <span class="num">${secs} s</span>. ${passed === checks.length
      ? `<span class="res-ok">All ${checks.length} checks passed</span>`
      : `<span class="res-wait">${passed} of ${checks.length} checks passed so far</span>`}`;
    expected = `<ul class="checklist">${checks.map((c) => `<li class="${c.ok ? 'ok' : 'wait'}"><span class="mark">${c.ok ? '✓' : '…'}</span><span>${esc(c.text)}</span></li>`).join('')}</ul>`;
  } else if (!running) {
    run += 'Choose a scenario and press Run.';
  }
  put('p-run', run);
  put('d-expected', expected);
}

// ---- Page skeleton (built once) -------------------------------------------------------------------------------
function buildLayout() {
  const nodeCards = store.status.nodes.map((n, i) => `<article class="card node" aria-labelledby="node-h-${i}">
      <div class="card-top">${badge(esc(String(n.label).replace(/^Node\s+/i, '').slice(0, 2)))}<h3 class="name" id="node-h-${i}">${esc(n.label)}</h3><span id="p-node-pill-${i}"></span>${goBtn('tech', `technical details for ${n.label}`)}</div>
      <div class="card-body" id="p-node-${i}"></div></article>`).join('');
  main.innerHTML = `
    <div class="wrap hero">
      <section class="hero-left" aria-labelledby="overview-h">
        <h2 class="hero-title" id="overview-h">Feeder overview</h2>
        ${demoTabs()}
        <div class="status" id="status-card" aria-live="polite">
          <h2 class="label">Feeder status</h2>
          <div id="p-status"></div>
          <button type="button" class="link as-btn" data-open="why" id="why-link">Why this status?</button>
        </div>
        <article class="card shutdown">
          ${cardTop(svg('command'), 'Shutdown', 'iso', 'shutdown details')}
          <dl class="steps" id="p-iso"></dl>
          <p class="iso-note" id="p-iso-note"></p>
        </article>
      </section>
      <div class="hero-right">
        <section class="grid" aria-label="Node readings and fault location">
          ${nodeCards}
          <article class="card feature" id="loc-card">${cardTop(svg('pin'), 'Fault location', 'section', 'how the section was estimated')}<div class="card-body" id="p-location"></div></article>
        </section>
        <div class="quiet" aria-label="Events and controller">
          <button type="button" class="stat" data-open="allev">${svg('list')}<span class="stat-name">Events</span><span class="dot" id="p-count-dot"></span><span class="stat-text" id="p-count"></span></button>
          <button type="button" class="stat" data-open="tech">${svg('chip')}<span class="stat-name">Controller</span><span class="dot" id="p-ctrl-dot"></span><span class="stat-text" id="p-ctrl"></span></button>
        </div>
      </div>
    </div>
    <section class="band" aria-label="Feeder diagram, events and details">
      <div class="wrap">
        <div class="band-head"><h2>Feeder</h2><div class="legend">${diagramLegend()}</div></div>
        <div class="panel">
          <div id="p-diagram"></div>
          <div class="gauge-legend" id="p-gauge-legend"></div>
        </div>
        <div class="band-head"><h2>Recent events<span class="count-chip" id="p-ev-chip">0</span></h2><a class="link" href="${csvUrl()}" download>Download CSV</a></div>
        <ul class="tiles" id="p-events"></ul>
        <div class="split">
          <div class="panel">
            <h3 class="panel-title">History</h3>
            <details class="row" data-key="allev"><summary id="allev-summary">View all events</summary><div class="dbody" id="d-allev"></div></details>
          </div>
          <div class="panel">
            <h3 class="panel-title">Details</h3>
            <details class="row" data-key="why"><summary id="why-summary">Why this status?</summary><div class="dbody" id="d-why"></div></details>
            <details class="row" data-key="section"><summary>How was the section estimated?</summary><div class="dbody" id="d-section"></div></details>
            <details class="row" data-key="iso"><summary>Shutdown details</summary><div class="dbody" id="d-iso"></div></details>
            <details class="row" data-key="tech"><summary>Technical details</summary><div class="dbody" id="d-tech"></div></details>
          </div>
        </div>
        <footer class="foot">Fault locations are estimates from voltage readings, not proof of a physical break. This page cannot operate any switch.</footer>
      </div>
    </section>`;

  // Choose the diagram orientation from the space available (vertical on phones).
  const holder = document.getElementById('p-diagram');
  new ResizeObserver(() => {
    const v = holder.clientWidth < 480;
    if (v !== vertical) { vertical = v; delete lastHtml['p-diagram']; render(); }
  }).observe(holder);
}

function renderNotices(s) {
  const live = document.getElementById('live-strip');
  live.hidden = isDemo();
  if (!isDemo()) {
    setText('live-strip-text', fromTestSender(s)
      ? 'Live · test sender, not real hardware'
      : 'Live · hardware not yet tested');
  }
  const storage = document.getElementById('storage-strip');
  storage.hidden = s.storage?.ok !== false;
  if (s.storage?.ok === false) storage.textContent = `Database problem: ${s.storage.last_error}. Detection continues, but event history may be incomplete.`;
}

function render() {
  const s = store.status;
  if (!s) return;
  renderNotices(s);
  renderStatus(s);
  renderIsolation(s);
  renderFeeder(s);
  if (isDemo()) renderDemo(s);
}

let queued = false;
function scheduleRender() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; render(); });
}

// Remember which event panels are open; load an event's details when it is opened.
// ("toggle" does not bubble, so listen in the capture phase.)
document.addEventListener('toggle', (ev) => {
  const d = ev.target;
  if (!(d instanceof HTMLDetailsElement) || !d.dataset.event) return;
  if (d.open) {
    openPanels.add(d.dataset.key);
    const id = Number(d.dataset.event);
    if (!eventDetails.has(id)) loadEventDetail(id);
  } else {
    openPanels.delete(d.dataset.key);
  }
}, true);

main.addEventListener('change', (ev) => {
  if (ev.target.id === 'scenario-pick') { pickTouched = true; renderDoes(); }
});

// A card's arrow: open the panel that explains it, bring it into view and move the focus there.
function openPanel(key) {
  const d = main.querySelector(`details[data-key="${key}"]`);
  if (!d) return;
  d.open = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  d.querySelector('summary').focus({ preventScroll: true });
}

main.addEventListener('click', async (ev) => {
  const opener = ev.target.closest('[data-open]');
  if (opener) { openPanel(opener.dataset.open); return; }
  const b = ev.target.closest('#run-btn');
  if (!b || starting) return;
  actionError = '';
  starting = true;
  b.disabled = true;
  pickTouched = false;
  try {
    await postJson('/sim/run', { scenario_id: document.getElementById('scenario-pick').value, fresh: true });
  } catch (err) {
    actionError = `Could not start the scenario: ${err.message}`;
  }
  starting = false;
  b.disabled = false;
  b.focus({ preventScroll: true });
  loadEvents();
  scheduleRender();
});

function renderConnection(state) {
  const el = document.getElementById('connection');
  const text = { live: 'Connected', reconnecting: 'Disconnected' }[state] ?? 'Connecting…';
  el.className = `connection ${state}`;
  el.title = text;
  el.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="conn-text">${text}</span>`;
  const strip = document.getElementById('conn-strip');
  strip.hidden = state !== 'reconnecting';
  strip.textContent = `Connection to the monitoring server lost. Retrying automatically. Values shown are from ${store.lastStatusAt ? fmtTime(store.lastStatusAt) : 'earlier'} and may be out of date.`;
}

// ---- DEMO / LIVE switch ---------------------------------------------------------------
// DEMO = simulation running inside this browser tab (nothing is sent anywhere).
// LIVE = the monitoring server (Cloudflare Worker online, or `npm start` on the laptop).
// The choice is kept in the address (?mode=demo / ?mode=live) and remembered in this browser.
// Switching reloads the page, so the two modes never share any data on screen.
function wantedMode() {
  const fromUrl = new URLSearchParams(location.search).get('mode');
  if (fromUrl === 'demo' || fromUrl === 'live') {
    try { localStorage.setItem('lv-mode', fromUrl); } catch { /* storage blocked */ }
    return fromUrl;
  }
  try { return localStorage.getItem('lv-mode') === 'demo' ? 'demo' : 'live'; } catch { return 'live'; }
}

function renderModeSwitch(active, liveNote = '') {
  const el = document.getElementById('mode-switch');
  const opt = (mode, title, hint, disabledNote) => `<button type="button" role="radio" class="ms-opt ${mode}${active === mode ? ' on' : ''}"
      data-mode="${mode}" aria-checked="${active === mode}" title="${esc(disabledNote || hint)}" ${disabledNote ? 'disabled' : ''}>${title}</button>`;
  el.innerHTML = opt('demo', 'Demo', 'Simulated data, runs in this browser') + opt('live', 'Live', 'Readings from the real device', liveNote);
  el.hidden = false;
  el.onclick = (e) => {
    const b = e.target.closest('button[data-mode]');
    if (!b || b.disabled || b.dataset.mode === active) return;
    const url = new URL(location.href);
    url.searchParams.set('mode', b.dataset.mode);
    location.assign(url);
  };
}

let demoEngine = null;

async function boot() {
  const want = wantedMode();
  renderModeSwitch(want);
  try {
    if (want === 'demo') {
      demoEngine = await loadDemoEngine();
      useLocalBackend(demoEngine);
    }
    const [config, topology, status] = await Promise.all([getJson('/config'), getJson('/topology'), getJson('/status')]);
    store.config = config;
    store.topology = topology;
    store.status = status;
    if (isDemo()) {
      buttons = (await getJson('/sim/scenarios')).scenarios.filter((x) => x.button).sort((a, b) => a.button.order - b.button.order);
    }
  } catch (err) {
    const fix = want === 'demo'
      ? 'The demo files could not be loaded.'
      : window.LV_API_BASE
        ? `Check that the backend at ${esc(window.LV_API_BASE)} is deployed and that ALLOWED_ORIGINS includes this page's address. You can still use <b>Demo</b> with the switch at the top.`
        : 'Start it with <b>npm start</b> (live) or <b>npm run sim</b> and try again, or use <b>Demo</b> with the switch at the top.';
    main.innerHTML = `<div class="wrap"><div class="error" role="alert"><p>Cannot reach the monitoring server (${esc(err.message)}). ${fix}</p>
      <p style="margin-top:12px"><button type="button" class="tab" id="retry">Try again</button></p></div></div>`;
    document.getElementById('retry').addEventListener('click', () => location.reload());
    renderConnection('reconnecting');
    return;
  }
  // A laptop server started with `npm run sim` is itself a DEMO server: no LIVE there.
  renderModeSwitch(isDemo() ? 'demo' : 'live',
    isDemo() && !demoEngine ? 'This server runs in demo mode (npm run sim). Start it with npm start for live data.' : '');
  const demoChip = document.getElementById('demo-strip');
  demoChip.hidden = !isDemo();
  demoChip.title = demoEngine
    ? 'All readings and switch signals are made up, and no real switch is used. It runs only in this tab and clears when you reload.'
    : 'All readings and switch signals are made up by the demo server, and no real switch is used.';
  const csvTop = document.getElementById('csv-top');
  csvTop.href = csvUrl();
  csvTop.hidden = false;
  if (demoEngine) {
    document.addEventListener('click', (e) => {
      if (!e.target.closest(`a[href="${LOCAL_CSV_HREF}"]`)) return;
      e.preventDefault();
      const url = URL.createObjectURL(new Blob([demoEngine.csv()], { type: 'text/csv' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: 'events-SIMULATED-demo.csv' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  store.on('status', scheduleRender);
  store.on('connection', renderConnection);
  let t = null;
  store.on('events', () => { clearTimeout(t); t = setTimeout(loadEvents, 400); });
  store.on('history_cleared', loadEvents);
  buildLayout();
  render();
  loadEvents();
  connectLive(store, demoEngine);
}

boot();
