// Builds the synopsis by filling the college template (header, cover, index) and adding the 11 sections.
const fs = require('fs'), path = require('path');
const TPL = process.env.TPL;              // unpacked template dir
const OUT = process.env.OUT;              // output dir (unpacked docx)
const PAGES = process.env.PAGES ? JSON.parse(fs.readFileSync(process.env.PAGES, 'utf8').replace(/^﻿/, '')) : {};
const HERE = __dirname;

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(TPL, OUT, { recursive: true });

// ---------- helpers ----------
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const FONT = '<w:rFonts w:ascii="Times New Roman" w:eastAsia="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
function rpr(o = {}) {
  const sz = o.sz || 24;
  return `<w:rPr>${FONT}${o.b ? '<w:b/><w:bCs/>' : ''}${o.i ? '<w:i/><w:iCs/>' : ''}<w:color w:val="000000"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="en-IN"/></w:rPr>`;
}
// inline markup: **bold**, __italic__
function runs(text, o = {}) {
  const out = [];
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/);
  for (const p of parts) {
    if (!p) continue;
    let oo = { ...o }, t = p;
    if (p.startsWith('**')) { oo.b = true; t = p.slice(2, -2); }
    else if (p.startsWith('__')) { oo.i = true; t = p.slice(2, -2); }
    out.push(`<w:r>${rpr(oo)}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`);
  }
  return out.join('');
}
function P(text, o = {}) {
  const jc = o.align || 'both';
  const sp = `<w:spacing w:before="${o.before || 0}" w:after="${o.after === undefined ? 80 : o.after}" w:line="${o.line || 276}" w:lineRule="auto"/>`;
  const ind = o.ind ? `<w:ind w:left="${o.ind}" ${o.right ? `w:right="${o.right}"` : ''}/>` : '';
  return `<w:p><w:pPr>${o.keepNext ? '<w:keepNext/>' : ''}${o.numId ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${o.numId}"/></w:numPr>` : ''}${sp}${ind}<w:jc w:val="${jc}"/></w:pPr>${runs(text, o)}</w:p>`;
}
let bmId = 100;
function H1(n, title, key) {
  const id = bmId++;
  return `<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:keepNext/><w:pageBreakBefore/><w:spacing w:before="0" w:after="240" w:line="360" w:lineRule="auto"/><w:jc w:val="left"/><w:outlineLvl w:val="0"/></w:pPr><w:bookmarkStart w:id="${id}" w:name="${key}"/><w:r>${rpr({ b: true, sz: 32 })}<w:t>${n}. ${esc(title)}</w:t></w:r><w:bookmarkEnd w:id="${id}"/></w:p>`;
}
const H2 = (t) => `<w:p><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100" w:line="360" w:lineRule="auto"/><w:jc w:val="left"/><w:outlineLvl w:val="1"/></w:pPr><w:r>${rpr({ b: true, sz: 26 })}<w:t>${esc(t)}</w:t></w:r></w:p>`;
const BUL = 900;
let numCount = 0; const extraNums = [];
function newNum() { const id = 910 + (numCount++); extraNums.push(id); return id; }
const bullets = items => items.map(t => P(t, { numId: BUL, after: 60 })).join('');
const numbered = items => { const id = newNum(); return items.map(t => P(t, { numId: id, after: 80 })).join(''); };

function table(widths, rows, o = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const sz = o.sz || 22;
  const grid = widths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
  const trs = rows.map((r, ri) => {
    const head = ri === 0 && o.header !== false;
    let colPtr = 0;
    const tcs = r.map((c, ci0) => {
      const cell = typeof c === 'object' ? c : { t: c };
      const ci = colPtr; colPtr += cell.span || 1;
      const cw = widths.slice(ci, ci + (cell.span || 1)).reduce((a, b) => a + b, 0);
      const paras = String(cell.t).split('\n').map(line =>
        `<w:p><w:pPr>${ri < rows.length - 1 ? '<w:keepNext/>' : ''}<w:spacing w:before="50" w:after="50" w:line="252" w:lineRule="auto"/><w:jc w:val="${cell.align || (head ? 'center' : (o.aligns && o.aligns[ci]) || 'left')}"/></w:pPr>${runs(line, { sz, b: head || cell.b })}</w:p>`).join('');
      const shade = head ? '<w:shd w:val="clear" w:color="auto" w:fill="D9D9D9"/>' : (cell.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${cell.shade}"/>` : '');
      return `<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/>${cell.span ? `<w:gridSpan w:val="${cell.span}"/>` : ''}${shade}<w:vAlign w:val="center"/></w:tcPr>${paras}</w:tc>`;
    }).join('');
    return `<w:tr><w:trPr><w:cantSplit/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${tcs}</w:tr>`;
  }).join('');
  const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${bd}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${trs}</w:tbl>` + (o.nospace ? '' : P('', { after: 60, line: 240 }));
}
const caption = t => P(t, { align: 'center', b: true, sz: 22, after: 200, line: 276 });
let drawId = 10;
function img(rid, name, descr, cxDxa, ratio) {
  const cx = Math.round(cxDxa * 635), cy = Math.round(cx * ratio);
  const id = drawId++;
  return `<w:p><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="60" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${name}" descr="${esc(descr)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

// ---------- content (condensed: one page per section) ----------
const W = 9639;
let body = '';

// 1 INTRODUCTION
body += H1(1, 'Introduction', 'sec1');
body += H2('1.1 Background and Problem');
body += P('Low-voltage (LV) overhead conductors carry 240 V single-phase or 415 V three-phase supply on poles between the distribution transformer and consumers. Storms, falling branches, corrosion, vehicle impact and overloading can break them. The end still connected to the transformer stays live; if it falls on dry or high-resistance ground the fault current may be only a few amperes, below the upstream fuse’s operating threshold. The conductor then stays energised and can electrocute people or animals, and the utility may not learn of it until someone reports it.');
body += H2('1.2 Proposed Project');
body += P('This project develops a **low-cost monitoring and early-warning prototype** for an LV AC overhead line. Voltage-sensing nodes placed along the line report to a central ESP32 controller, which decides locally whether to open an isolation switch and sends its measurements over Wi-Fi (HTTPS) to a cloud service. The service judges every node (normal, low voltage, no supply or no valid data), estimates the section with a suspected interruption by comparing neighbouring nodes, records separately whether a shutdown was commanded and whether the switch feedback confirms it, and keeps an event history shown on a web dashboard.');
body += H2('1.3 Design Principle');
body += P('Voltage readings alone cannot prove that a wire is physically broken, because a blown fuse, an open switch or a loose joint look the same. The system therefore reports a fault as **suspected** and a location as **possible**, never as “conductor broken”. Missing or invalid data is never treated as 0 V. Protection stays on the controller; the website only displays and never operates a switch.');
body += H2('1.4 Scope and Limitations');
body += bullets([
  '**In scope:** a single-phase radial test feeder on an isolated, current-limited supply; three nodes, one isolation switch; voltage-based detection, section estimation, event log, dashboard, simulator.',
  '**Not in scope:** certified protection equipment; the exact point of a break inside a section; automatic reclosing or remote switching (local reset button only).',
  '**Limitations:** node electronics must be powered independently of the monitored line. Thresholds are configurable placeholders until calibrated; no accuracy, response-time or safety figures are claimed.']);

// 2 PROBLEM STATEMENT
body += H1(2, 'Problem Statement', 'sec2');
body += H2('2.1 Problem Context');
body += P('A low-voltage overhead wire can break and fall to the ground, but the fault current may be too small to make the normal fuse operate. The broken wire can therefore remain live and dangerous, and the utility may not know about it until someone reports it. Detection based only on current magnitude can fail for such a high-resistance condition.');
body += H2('2.2 Problem Statement');
body += P('To design and demonstrate a low-cost system that monitors the voltage at several points of a low-voltage AC overhead line, detects a suspected conductor break or loss of supply, estimates the affected section of the line, supports a locally decided isolation of the faulty feeder, and presents the information clearly to an operator, without ever presenting missing or simulated data as a real measurement.', { ind: 567, right: 567, i: true });
body += H2('2.3 Design Constraints and Requirements (design goals, not demonstrated results)');
body += table([2300, 7339], [
  ['Requirement', 'Stated project requirement'],
  ['Operating level', 'LV feeders (240 V single-phase / 415 V three-phase in the field); the prototype uses an isolated, current-limited low-voltage test supply'],
  ['Selectivity', 'No unnecessary alarms during load switching, motor starting or routine dips (limits, hysteresis, persistence times)'],
  ['Availability', 'Local protection works without internet or the website; node electronics powered independently of the monitored line'],
  ['Data integrity', 'Missing, stale or invalid data is never shown as 0 V or as a conductor break'],
  ['Cost', 'Low per-node cost for utility-scale use; prototype hosted on free-plan services'],
  ['Installation', 'Pole-mountable, weather-proof, essentially maintenance-free (goal for a field version)']
]);

// 3 OBJECTIVES
body += H1(3, 'Objectives', 'sec3');
body += P('The objectives of the project are:', { after: 80 });
body += numbered([
  '**Measure** the RMS voltage at three monitoring points (Node A, Node B and Node C) along a low-voltage test line.',
  '**Detect** low voltage and loss of supply at each node using configurable limits and time delays, so that brief dips do not cause false alarms.',
  '**Estimate the section** of the line between two nodes where an interruption is suspected.',
  '**Isolate locally:** the local controller decides on and performs isolation; “shutdown commanded” and “switch feedback confirms open” are reported separately.',
  '**Detect communication problems:** a node or controller that stops reporting is shown as Stale Data or Offline, never as zero volts or a conductor break.',
  '**Store an event history** with CSV export that survives restarts.',
  '**Provide a web dashboard** in plain language, with a DEMO mode (simulation) and a LIVE mode (real device).',
  '**Host the system within free-plan limits** so that the demonstration costs nothing.']);
body += H2('Mapping of Objectives to the Proposed Work');
body += table([600, 3900, 5139], [
  ['No.', 'Objective', 'How it is addressed'],
  [{ t: '1', align: 'center' }, 'Measure RMS voltage at three points', 'ESP32 with voltage sensing at Nodes A, B, C (Sections 5 and 6)'],
  [{ t: '2', align: 'center' }, 'Detect low voltage and loss of supply', 'Node judge: limits, hysteresis, persistence (Section 5)'],
  [{ t: '3', align: 'center' }, 'Estimate the affected section', 'Locator comparing neighbouring nodes (Section 5)'],
  [{ t: '4', align: 'center' }, 'Local isolation; command vs feedback', 'ESP32 protection logic; feeder status (Section 5)'],
  [{ t: '5', align: 'center' }, 'Detect communication problems', 'Freshness check: Stale Data, Offline (Section 5)'],
  [{ t: '6', align: 'center' }, 'Store an event history', 'Event log with CSV export (Section 7)'],
  [{ t: '7', align: 'center' }, 'Web dashboard, DEMO and LIVE modes', 'Dashboard and simulator (Section 7)'],
  [{ t: '8', align: 'center' }, 'Free-plan hosting', 'Cloudflare and Vercel free plans (Section 7)']
], { sz: 20 });

// 4 LITERATURE SURVEY
body += H1(4, 'Literature Survey', 'sec4');
body += P('Eleven documents (1990–2024) were reviewed [1]–[11], covering broken-conductor detection and isolation, IoT-based fault monitoring, protective relaying, the utility’s problem statement and safety regulations.');
body += H2('4.1 Key Findings');
body += bullets([
  'High-resistance ground faults can draw too little current to operate upstream fuses or over-current relays.',
  'Voltage-based indicators (undervoltage, rate of voltage change, negative-sequence voltage) can beat current magnitude for detecting breaks.',
  'Distributed measurements along a feeder are needed to find the affected section; utility-grade schemes are too costly for LV feeders, and some low-cost IoT systems give alerts without isolation or localisation.']);
body += H2('4.2 Research Gap');
body += P('Substation-only monitoring may not show which section broke, current-based detection can fail for a high-resistance break, and the reviewed voltage-based approaches are limited by simulation-only validation, expensive hardware, or alerts without isolation. The gap is the lack of a reported low-cost system that detects a break from its voltage signature, compares neighbouring nodes to estimate the section, supports a local isolation decision, and presents the result honestly. The project is an engineering combination of established techniques, not a claim that each is new.');
body += H2('4.3 Proposed Approach Compared with Existing Limitations');
body += table([4000, 5639], [
  ['Existing approach or limitation', 'Proposed project approach'],
  ['Protection sensed only at the substation: location unknown.', 'Nodes placed section by section; interruption localised to the section between two nodes.'],
  ['Fault-current detection fails for a high-resistance break.', 'Decisions based on voltage: low voltage and loss of supply at each node.'],
  ['Single-threshold decisions mistake load switching or dips for faults.', 'Limits with hysteresis and persistence times; neighbouring nodes compared before naming a section.'],
  ['Some IoT systems only send an alert; the line stays live.', 'The local ESP32 decides on isolation; command and feedback are reported separately.'],
], { sz: 20 });

// 5 METHODOLOGY
body += H1(5, 'Proposed Methodology', 'sec5');
body += P('The ESP32 controller reads Nodes A, B and C, decides on isolation locally and reports to the cloud every 5 s; DEMO mode runs the same logic in the browser.', { after: 20 });
body += img('rId101', 'Figure 1', 'System architecture of the proposed monitoring system', 6500, 520 / 1000);
body += caption('Figure 1: Block diagram of the proposed system');
body += H2('5.1 Working Sequence');
body += numbered([
  '**Measure:** the ESP32 measures RMS voltage at each node and decides isolation locally.',
  '**Report:** a JSON report goes out every 5 s with a device key (wrong keys are rejected).',
  '**Judge nodes:** Normal, Low or Absent with hysteresis and persistence times; Stale Data then Offline when silent; never 0 V.',
  '**Locate:** supply at A but none at B and C: between A and B; otherwise “Location uncertain”.',
  '**Status and log:** one of five statuses (ISOLATED only when feedback confirms open); one event per problem is saved and shown on the dashboard.']);
body += H2('5.2 Demonstration, Testing and Work Plan');
body += table([1700, 4939, 3000], [
  ['Period', 'Planned work', 'Status'],
  ['Oct 2026', 'Literature study; simulation; detection limits', 'Done (limits are placeholders)'],
  ['Nov–Dec 2026', 'Components, PCB, procurement; firmware (sampling, RMS, local protection)', 'Hardware pending; core logic tested on a PC'],
  ['Jan 2027', 'Wi-Fi/HTTPS link, backend, dashboard; Review-2', 'Deployed; live tests pending'],
  ['Feb–Apr 2027', 'Three-node scaled lab feeder (lamp loads, isolated current-limited supply, guide-approved safety procedure); isolation testing; Review-3', 'Pending']
], { sz: 18, nospace: true });

// 6 HARDWARE
body += H1(6, 'Hardware Requirements', 'sec6');
body += P('Hardware of the three-node scaled laboratory prototype with tentative costs (indicative retail prices, not final quotations). Quantities are those listed at Review-1 and will be revised by the hardware team to match the final node arrangement.', { after: 120 });
body += table([480, 2350, 3239, 620, 1475, 1475], [
  ['Sr.', 'Component', 'Role / specification', 'Qty', 'Unit cost (₹)', 'Total (₹)'],
  ['1', 'ESP32-WROOM-32 board', 'Controller: local protection, measurement and reporting; Wi-Fi', { t: '3', align: 'center' }, { t: '450', align: 'right' }, { t: '1,350', align: 'right' }],
  ['2', 'ZMPT101B voltage sensor', 'AC voltage sensing, 0–250 V module', { t: '4', align: 'center' }, { t: '180', align: 'right' }, { t: '720', align: 'right' }],
  ['3', 'Relay / contactor with driver', 'Isolation switch: 25 A, 240 V, opto-isolated', { t: '3', align: 'center' }, { t: '650', align: 'right' }, { t: '1,950', align: 'right' }],
  ['4', 'Isolated SMPS and backup power', '230 V to 5 V, Li-ion, supercapacitor; keeps node electronics independent of the monitored line', { t: '3', align: 'center' }, { t: '700', align: 'right' }, { t: '2,100', align: 'right' }],
  ['5', 'PCB, enclosure and mounting', 'Two-layer PCB and IP65 pole-mount box', { t: '4', align: 'center' }, { t: '950', align: 'right' }, { t: '3,800', align: 'right' }],
  ['6', 'Scaled feeder demo model', 'Poles, wiring, lamp loads and MCB', { t: '1', align: 'center' }, { t: '3,000', align: 'right' }, { t: '3,000', align: 'right' }],
  ['7', 'Miscellaneous', 'Connectors, MOV, TVS, fuses, etc. (cloud hosting: ₹0)', { t: '—', align: 'center' }, { t: '—', align: 'center' }, { t: '4,000', align: 'right' }],
  [{ t: 'Estimated total', b: true, span: 5, align: 'right' }, { t: '16,920', b: true, align: 'right' }]
], { sz: 20 });
body += H2('6.1 Other Hardware Items');
body += bullets([
  '**Reset button:** a local button on the controller; there is no remote reset.',
  '**Test supply and protection:** an isolated, current-limited supply with fuses and an enclosure, built and supervised as the project guide requires.',
  '**To be confirmed:** the switch-feedback arrangement (auxiliary contact, voltage sense or not fitted) and the isolation and calibration methods for voltage sensing.']);
body += P('Review-1 estimated that at volume the bill of materials per node could fall to about ₹2,500–₹3,000; this is an estimate, not a supplier quotation.', { before: 60 });

// 7 SOFTWARE
body += H1(7, 'Software Requirements', 'sec7');
body += H2('7.1 Software Modules (completed and tested without hardware)');
body += table([2300, 7339], [
  ['Layer', 'What it does'],
  ['Report checker', 'Rejects malformed or impossible reports; spots duplicate and late messages; checks the device key'],
  ['Node judge', 'Per node: usable reading? Normal, low or absent, and has it lasted long enough (timers, hysteresis)?'],
  ['Locator', 'Compares nodes along the line to estimate the affected section, or states “location uncertain”'],
  ['Feeder status', 'Combines node results with the controller’s switch report into one of five statuses'],
  ['Event log', 'One event per problem, opened and closed automatically, saved in a database, with CSV export'],
  ['Dashboard', 'Status, isolation status, line diagram, fault location, voltage dials, recent events, DEMO / LIVE switch'],
  ['Simulator', 'Simulated line and controller; 18 scenarios including five one-click demo buttons'],
  ['ESP32 firmware skeleton', 'Measurement, RMS, local protection logic and reporting; core logic tested on a PC, board code not yet compiled or tested on hardware']
], { sz: 20 });
body += H2('7.2 Technology Used (ESP32 programming tool and PCB software to be confirmed)');
body += table([2000, 3639, 4000], [
  ['Area', 'Choice', 'Reason'],
  ['Backend logic', 'JavaScript (Node.js), one shared code base', 'Same detection code runs on the laptop, in the cloud and in the browser demo'],
  ['Cloud', 'Cloudflare Workers + D1 (free plan)', '₹0 hosting; HTTPS built in'],
  ['Dashboard hosting', 'Vercel (free Hobby plan)', 'Simple static hosting'],
  ['Frontend', 'Plain HTML / CSS / JavaScript, SVG dials', 'No heavy frameworks; easy to explain'],
  ['Database', 'SQLite (laptop) / D1 (cloud)', 'Event history that survives restarts'],
  ['Controller', 'ESP32, C++ (Arduino framework)', 'Wi-Fi, ADC, low cost'],
  ['Testing', '170 automated tests, 18 simulated scenarios', 'Behaviour verified without hardware']
], { sz: 20 });

// 8 APPLICATIONS
body += H1(8, 'Applications', 'sec8');
body += H2('8.1 Applications');
body += bullets([
  'Early warning of suspected broken conductors on LV overhead lines, with real-time feeder monitoring on a web dashboard.',
  'Identification and logging of the suspected faulty section; monitoring of rural and remote feeders where a broken conductor may stay live and unnoticed.',
  'Faster, safer maintenance by reducing patrol time; a teaching platform for IoT fault detection; a starting point for utility pilots after proper engineering and certification.']);
body += P('The same nodes could later be reused for load monitoring, power-quality logging and transformer studies.');
body += H2('8.2 Expected Outcomes and Benefits');
body += numbered([
  'A working three-node prototype reporting voltages to the dashboard in near real time.',
  'Correct identification of low voltage, loss of supply and communication loss, achieved in the simulator and to be verified on the hardware test line.',
  'Section estimation with an honest “uncertain” when evidence is insufficient, and a saved, exportable event history.',
  'A free-to-host demonstration that needs no special equipment to show the software side.']);
body += P('Expected benefits: reduced electrocution risk, faster identification of the affected section, a local automatic isolation decision and faster operator notification. These are goals, not measured outcomes.');
body += H2('8.3 Future Scope');
body += numbered([
  '**Exact fault location** on a GIS feeder map rather than only the section.',
  '**On-node machine learning** to distinguish a break from a blown fuse or loose joint.',
  '**Predictive maintenance** from trends in sag, temperature and loading.',
  '**Utility integration:** alarms to SCADA/ADMS using IEC 61850 or DNP3.',
  '**Energy-harvesting nodes** (current transformer or small PV cell) and a **self-healing LoRa mesh**.',
  '**Additional indicators and controlled restoration:** dV/dt and current sensing, and restoration after a verified stable-voltage window with lockout on repeated trips.']);

// 9 PO-PSO
body += H1(9, 'PO–PSO Mapping', 'sec9');
body += P('Correlation levels: 3 – High, 2 – Medium, 1 – Low. This is the team’s proposed mapping, to be approved by the project guide.', { after: 100 });
body += table([1000, 3700, 900, 4039], [
  ['PO', 'Programme outcome', 'Level', 'Justification in this project'],
  ['PO1', 'Engineering knowledge', { t: '3', align: 'center' }, 'Electrical, electronics, embedded and communication fundamentals applied to voltage sensing and fault detection'],
  ['PO2', 'Problem analysis', { t: '3', align: 'center' }, 'Analysis of high-resistance conductor breakage and why current-based protection may not operate'],
  ['PO3', 'Design / development of solutions', { t: '3', align: 'center' }, 'Design of nodes, detection logic, section estimate and isolation arrangement'],
  ['PO4', 'Conduct investigations of complex problems', { t: '2', align: 'center' }, 'Simulation, laboratory measurement and evaluation on a scaled feeder'],
  ['PO5', 'Modern tool usage', { t: '2', align: 'center' }, 'ESP32 development, simulator, cloud services and dashboard tools'],
  ['PO6', 'The engineer and society', { t: '3', align: 'center' }, 'Reduces electrocution risk to people and animals from live fallen conductors'],
  ['PO7', 'Environment and sustainability', { t: '2', align: 'center' }, 'Safer, more reliable distribution; low-cost design on free-tier services'],
  ['PO8', 'Ethics', { t: '1', align: 'center' }, 'Honest reporting of what the system can and cannot prove'],
  ['PO9', 'Individual and team work', { t: '2', align: 'center' }, 'Work shared across hardware, software and dashboard'],
  ['PO10', 'Communication', { t: '2', align: 'center' }, 'Plain-language dashboard, documentation and reviews'],
  ['PO11', 'Project management and finance', { t: '2', align: 'center' }, 'Work plan, budget estimate and free-tier hosting'],
  ['PO12', 'Life-long learning', { t: '2', align: 'center' }, 'Learning IoT communication, cloud services and embedded protection'],
  ['PSO1–PSO3', 'To be inserted as per the department’s approved PSO list', { t: '—', align: 'center' }, 'To be mapped after confirmation with the project guide']
], { sz: 20 });

// 10 SDGs
body += H1(10, 'Sustainable Development Goals (SDGs)', 'sec10');
body += P('The project contributes to the following United Nations Sustainable Development Goals.', { after: 120 });
body += table([2700, 6939], [
  ['Sustainable Development Goal', 'Relevance to the project'],
  ['SDG 3: Good Health and Well-being', 'Aims to reduce the risk of electrocution of people and animals from live broken conductors.'],
  ['SDG 7: Affordable and Clean Energy', 'Supports safer and more reliable electricity supply through a low-cost monitoring solution.'],
  ['SDG 9: Industry, Innovation and Infrastructure', 'Applies IoT monitoring to make existing low-voltage distribution infrastructure more resilient.'],
  ['SDG 11: Sustainable Cities and Communities', 'Improves safety in communities, including rural and remote areas served by overhead feeders.']
]);

// 11 REFERENCES
body += H1(11, 'References', 'sec11');
const refs = [
  '“Reliable broken conductor fault detection for low voltage interconnected distribution lines,” IEEE Conference Publication, IEEE Xplore, 2020.',
  '“Broken conductor detection in low voltage network using TT transform,” IEEE Conference Publication, IEEE Xplore, 2023.',
  '“Development of open (broken) conductor detection system for high resistivity areas,” IEEE Conference Publication, IEEE Xplore, 2018.',
  '“Broken conductor detection for overhead line distribution system,” IEEE Conference Publication, IEEE Xplore, 2011.',
  '“Conductor break detection in distribution system through negative sequence voltage,” __Ingeniería Energética__, vol. 42, no. 3, 2021.',
  '“Detection and isolation of broken conductors in power systems,” Schweitzer Engineering Laboratories, Inc., technical paper.',
  'B. Chandan __et al.__, “An IoT-based transmission line fault monitoring system,” in __Recent Advances in Signals and Systems__, Lecture Notes in Electrical Engineering, vol. 1227. Singapore: Springer, 2024.',
  'S. Ebron, D. L. Lubkeman, and M. White, “A neural network approach to the detection of incipient faults on power distribution feeders,” __IEEE Trans. Power Del.__, vol. 5, no. 2, pp. 905–914, Apr. 1990.',
  '__IEEE Guide for Protective Relay Applications to Distribution Lines__, IEEE Std C37.230.',
  'Smart India Hackathon, Problem Statement SIH25063, Government of Kerala / Kerala State Electricity Board Ltd.',
  'Central Electricity Authority, “Measures relating to safety and electric supply,” Regulations, Government of India, as amended.'];
refs.forEach((r, i) => {
  body += `<w:p><w:pPr><w:spacing w:before="0" w:after="60" w:line="276" w:lineRule="auto"/><w:ind w:left="567" w:hanging="567"/><w:jc w:val="both"/></w:pPr>${runs(`[${i + 1}]\t`, { sz: 24 }).replace('<w:t xml:space="preserve">[' + (i + 1) + ']\t</w:t>', `<w:t>[${i + 1}]</w:t><w:tab/>`)}${runs(r)}</w:p>`;
});
body += P('', { after: 240, line: 240 });
const sigCell = (name, role) => `<w:tc><w:tcPr><w:tcW w:w="4819" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>${runs(name, { b: true })}</w:p><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>${runs(role, { b: true })}</w:p></w:tc>`;
body += `<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="4819"/><w:gridCol w:w="4819"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${sigCell('Dr. D. G. Khairnar', 'Project Guide')}${sigCell('Dr. Rutuja Deshmukh', 'H.O.D. E&TC')}</w:tr></w:tbl>`;
body += P('', { after: 0, line: 240 });


// ---------- assemble document.xml from template ----------
let doc = fs.readFileSync(path.join(TPL, 'word/document.xml'), 'utf8');
const bi = doc.indexOf('<w:body>') + 8;
const head = doc.slice(0, bi);
let cover = doc.slice(bi, doc.indexOf('<w:tbl>'));

// cover edits
const bigRun = (t, sz, b) => `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${b ? '<w:b/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="en-IN" w:eastAsia="en-IN"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
cover = cover.replace(/<w:r><w:rPr><w:lang w:val="en-IN" w:eastAsia="en-IN"\/><\/w:rPr><w:t>Project Title<\/w:t><\/w:r>/,
  bigRun('Detecting the Breakage of Low Voltage AC Distributed Overhead Conductors and Monitoring System', 32, true));
const names = ['Namrata Bhalerao', 'Aditya Bhosale', 'Samyak Bagde'];
let ni = 0;
cover = cover.replace(/<w:t>Student Name – PRN<\/w:t>/g, () => `<w:t xml:space="preserve">${names[ni++]} – PRN: ____________</w:t>`);
cover = cover.replace('<w:t>Name of Guide</w:t>', '<w:t>Project Guide: Dr. D. G. Khairnar</w:t>');
cover = cover.replace('<w:lastRenderedPageBreak/>', '');
cover = cover.replace('<w:pStyle w:val="NormalWeb"/><w:ind w:left="720"/>', '<w:pStyle w:val="NormalWeb"/><w:pageBreakBefore/><w:ind w:left="720"/>');

// index table (rebuilt, with PAGEREF fields)
const idx = [['1', 'Introduction', 'sec1'], ['2', 'Problem Statement', 'sec2'], ['3', 'Objectives', 'sec3'], ['4', 'Literature Survey', 'sec4'], ['5', 'Proposed Methodology', 'sec5'], ['6', 'Hardware Requirements', 'sec6'], ['7', 'Software Requirements', 'sec7'], ['8', 'Applications', 'sec8'], ['9', 'PO–PSO Mapping', 'sec9'], ['10', 'Sustainable Development Goals (SDGs)', 'sec10'], ['11', 'References', 'sec11']];
const IW = [975, 4963, 1134];
const icell = (w, inner, jc) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:spacing w:before="100" w:after="100" w:line="276" w:lineRule="auto"/><w:jc w:val="${jc}"/></w:pPr>${inner}</w:p></w:tc>`;
const fld = (key, cached) => `<w:r>${rpr({})}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rpr({})}<w:instrText xml:space="preserve"> PAGEREF ${key} \\h </w:instrText></w:r><w:r>${rpr({})}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rpr({})}<w:t>${cached}</w:t></w:r><w:r>${rpr({})}<w:fldChar w:fldCharType="end"/></w:r>`;
let itbl = `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="${IW[0] + IW[1] + IW[2]}" w:type="dxa"/><w:tblInd w:w="720" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>${IW.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
itbl += `<w:tr><w:trPr><w:tblHeader/></w:trPr>${icell(IW[0], runs('Sr. No', { b: true }), 'center')}${icell(IW[1], runs('Content', { b: true }), 'left')}${icell(IW[2], runs('Page No.', { b: true }), 'center')}</w:tr>`;
for (const [n, t, k] of idx) itbl += `<w:tr>${icell(IW[0], runs(n), 'center')}${icell(IW[1], runs(t), 'left')}${icell(IW[2], fld(k, PAGES[k] || '0'), 'center')}</w:tr>`;
itbl += '</w:tbl>';

// sectPr: header on all pages, footer page number except cover
let sect = doc.slice(doc.indexOf('<w:sectPr')).replace('</w:body></w:document>', '');
sect = sect.replace('<w:headerReference w:type="default" r:id="rId9"/>', '<w:headerReference w:type="default" r:id="rId9"/><w:headerReference w:type="first" r:id="rId9"/><w:footerReference w:type="default" r:id="rId103"/>');
sect = sect.replace('<w:cols w:space="720"/>', '<w:cols w:space="720"/><w:titlePg/>');
const newDoc = head + cover + itbl + body + sect + '</w:body></w:document>';
fs.writeFileSync(path.join(OUT, 'word/document.xml'), newDoc);

// ---------- footer, rels, content types, media, numbering ----------
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
fs.writeFileSync(path.join(OUT, 'word/footer1.xml'), `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0"/><w:jc w:val="center"/></w:pPr><w:r>${rpr({ sz: 22 })}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rpr({ sz: 22 })}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r>${rpr({ sz: 22 })}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rpr({ sz: 22 })}<w:t>1</w:t></w:r><w:r>${rpr({ sz: 22 })}<w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`);
fs.mkdirSync(path.join(OUT, 'word/media'), { recursive: true });
fs.copyFileSync(path.join(HERE, 'fig1b.png'), path.join(OUT, 'word/media/fig1.png'));
fs.copyFileSync(path.join(HERE, 'fig2.png'), path.join(OUT, 'word/media/fig2.png'));
const relP = path.join(OUT, 'word/_rels/document.xml.rels');
let rels = fs.readFileSync(relP, 'utf8');
rels = rels.replace('</Relationships>', '<Relationship Id="rId101" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/fig1.png"/><Relationship Id="rId102" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/fig2.png"/><Relationship Id="rId103" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>');
fs.writeFileSync(relP, rels);
const ctP = path.join(OUT, '[Content_Types].xml');
let ct = fs.readFileSync(ctP, 'utf8');
if (!/Extension="png"/i.test(ct)) ct = ct.replace('<Override', '<Default Extension="png" ContentType="image/png"/><Override');
ct = ct.replace('</Types>', '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
fs.writeFileSync(ctP, ct);

// numbering: bullet list + decimal lists
const numP = path.join(OUT, 'word/numbering.xml');
let num = fs.readFileSync(numP, 'utf8');
const absB = `<w:abstractNum w:abstractNumId="900"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:hint="default"/></w:rPr></w:lvl></w:abstractNum>`;
const absD = `<w:abstractNum w:abstractNumId="901"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:b="0" w:hint="default"/></w:rPr></w:lvl></w:abstractNum>`;
num = num.replace(/<w:num w:numId=/, absB + absD + '<w:num w:numId=');
let nums = `<w:num w:numId="${BUL}"><w:abstractNumId w:val="900"/></w:num>`;
for (const id of extraNums) nums += `<w:num w:numId="${id}"><w:abstractNumId w:val="901"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`;
num = num.replace('</w:numbering>', nums + '</w:numbering>');
fs.writeFileSync(numP, num);

// core properties
const coreP = path.join(OUT, 'docProps/core.xml');
let core = fs.readFileSync(coreP, 'utf8');
core = core.replace(/<dc:title>.*?<\/dc:title>|<dc:title\/>/, '<dc:title>Project Synopsis</dc:title>');
fs.writeFileSync(coreP, core);
console.log('built', OUT, 'bytes', newDoc.length);
