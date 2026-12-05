// Poster built on the college template's own slide (100 x 100 cm), layout, colours and font sizes.
const fs = require('fs'), path = require('path');
const TPL = process.env.TPL, OUT = process.env.OUT;
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(TPL, OUT, { recursive: true });
const G = JSON.parse(fs.readFileSync(path.join(__dirname, 'poster2_layout.json'), 'utf8'));

const c = v => Math.round(v * 360000);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let nid = 10; const id = () => nid++;
const GREEN = '76923C', BLUE = '8DB3E2', MAROON = '632523', HEAD_BLUE = '0070C0', CREAM = 'EBF1DE', BROWN = '974806',
  LBLUE = 'DCE6F2', LGREEN = 'EBF1DE', LORANGE = 'FDE9D9', GREY = 'F2F2F2', BLACK = '000000';

function runs(text, o = {}) {
  const out = [];
  for (const part of text.split(/(\*\*[^*]+\*\*)/)) {
    if (!part) continue;
    const bold = part.startsWith('**');
    out.push(run(bold ? part.slice(2, -2) : part, { ...o, b: o.b || bold }));
  }
  return out.join('');
}
function run(t, o) {
  const font = o.font || 'Times New Roman';
  return `<a:r><a:rPr lang="en-US" sz="${Math.round(o.sz * 100)}" b="${o.b ? 1 : 0}" i="${o.i ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${o.color || BLACK}"/></a:solidFill><a:latin typeface="${font}"/><a:cs typeface="${font}"/></a:rPr><a:t>${esc(t)}</a:t></a:r>`;
}
// template paragraph format: 6 pt after, 0.2" hanging indent, justified
function para(text, o = {}) {
  const algn = o.algn || 'just';
  const aft = o.aft === undefined ? 600 : o.aft;
  let bu = '<a:buNone/>', marL = 0, ind = 0;
  if (o.kind === 'dot') { marL = 182880; ind = -182880; bu = '<a:buFont typeface="Arial"/><a:buChar char="&#8226;"/>'; }
  if (o.kind === 'num') { marL = 457200; ind = -457200; bu = '<a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicPeriod"/>'; }
  return `<a:p><a:pPr marL="${marL}" indent="${ind}" algn="${algn}"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="${aft}"/></a:spcAft>${bu}</a:pPr>${runs(text, o)}</a:p>`;
}
function sp({ name, x, y, w, h, fill, line, lw = 5, geom = 'rect', paras = '', anchor = 't', ins = [0.5, 0.3, 0.5, 0.3], adj }) {
  const f = fill ? `<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill>` : '<a:noFill/>';
  const l = line ? `<a:ln w="${Math.round(lw * 12700)}"><a:solidFill><a:srgbClr val="${line}"/></a:solidFill></a:ln>` : '<a:ln><a:noFill/></a:ln>';
  const av = adj !== undefined ? `<a:avLst><a:gd name="adj" fmla="val ${adj}"/></a:avLst>` : '<a:avLst/>';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id()}" name="${esc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${c(x)}" y="${c(y)}"/><a:ext cx="${c(w)}" cy="${c(h)}"/></a:xfrm><a:prstGeom prst="${geom}">${av}</a:prstGeom>${f}${l}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${c(ins[0])}" tIns="${c(ins[1])}" rIns="${c(ins[2])}" bIns="${c(ins[3])}" anchor="${anchor}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paras || '<a:p><a:endParaRPr lang="en-US"/></a:p>'}</p:txBody></p:sp>`;
}
function arrow(x1, y1, x2, y2, o = {}) {
  const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
  const flip = `${x2 < x1 ? ' flipH="1"' : ''}${y2 < y1 ? ' flipV="1"' : ''}`;
  return `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id()}" name="${o.name || 'Arrow'}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm${flip}><a:off x="${c(x)}" y="${c(y)}"/><a:ext cx="${c(w)}" cy="${c(h)}"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${Math.round((o.lw || 5) * 12700)}"><a:solidFill><a:srgbClr val="${o.color || '1F3864'}"/></a:solidFill>${o.dash ? '<a:prstDash val="dash"/>' : ''}<a:tailEnd type="triangle" w="med" len="med"/></a:ln></p:spPr></p:cxnSp>`;
}
function box(name, x, y, w, h, lines, o = {}) {
  const sz = o.sz || G.diagSz;
  const ps = lines.map((t, i) => para(t, { algn: 'ctr', sz: i === 0 ? sz : sz - 2, b: i === 0, aft: 0, color: o.color || BLACK })).join('');
  return sp({ name, x, y, w, h, fill: o.fill || LBLUE, line: o.line || '1F3864', lw: 3, geom: 'roundRect', adj: 10000, paras: ps, anchor: 'ctr', ins: [0.2, 0.1, 0.2, 0.1] });
}
function label(name, x, y, w, h, text, o = {}) {
  return sp({ name, x, y, w, h, paras: para(text, { algn: o.algn || 'l', sz: o.sz || G.diagSz - 2, i: o.i, aft: 0, color: o.color || '1F3864', b: o.b }), anchor: 'ctr', ins: [0.1, 0, 0.1, 0] });
}
function sectionBar(name, x, y, w, text, green) {
  return sp({ name: name + ' heading', x, y, w, h: 1.82, fill: green ? GREEN : BLUE, line: BLACK, lw: 5, anchor: 'ctr', ins: [0.2, 0, 0.2, 0],
    paras: para(text.toUpperCase(), { algn: 'ctr', sz: 40, b: true, aft: 0, color: green ? 'FFFFFF' : MAROON }) });
}
function frame(name, x, y, w, h, paras = '', o = {}) {
  return sp({ name, x, y, w, h, line: BLACK, lw: 5, paras, anchor: 't', ins: o.ins || [0.6, 0.35, 0.6, 0.2] });
}
function subHeading(name, x, y, w, text) {
  return sp({ name, x, y, w, h: 2.02, fill: BLUE, line: BLACK, lw: 5, anchor: 'ctr', ins: [0.2, 0, 0.2, 0], paras: para(text, { algn: 'ctr', sz: 40, b: true, aft: 0 }) });
}
function caption(name, x, y, w, text, h = 1.7) {
  return sp({ name, x, y, w, h, anchor: 'ctr', ins: [0.1, 0, 0.1, 0], paras: para(text, { algn: 'ctr', sz: 30, b: true, aft: 0, font: 'Arial' }) });
}
function table(name, x, y, colW, rows, o = {}) {
  const sz = o.sz || G.tblSz, W = colW.reduce((a, b) => a + b, 0);
  const ln = tag => `<a:${tag} w="38100"><a:solidFill><a:srgbClr val="${BLACK}"/></a:solidFill></a:${tag}>`;
  const trs = rows.map((r, ri) => {
    const hdr = ri === 0;
    const tcs = r.map((t, ci) => {
      const fill = hdr ? BLUE : (ri % 2 === 0 ? LBLUE : 'FFFFFF');
      return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${para(t, { algn: hdr ? 'ctr' : 'l', sz, b: hdr || (ci === 0 && o.boldFirstCol), aft: 0 })}</a:txBody><a:tcPr marL="${c(0.3)}" marR="${c(0.3)}" marT="${c(0.15)}" marB="${c(0.15)}" anchor="ctr">${ln('lnL')}${ln('lnR')}${ln('lnT')}${ln('lnB')}<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill></a:tcPr></a:tc>`;
    }).join('');
    return `<a:tr h="${c(o.rowH || 2)}">${tcs}</a:tr>`;
  }).join('');
  return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id()}" name="${esc(name)}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${c(x)}" y="${c(y)}"/><a:ext cx="${c(W)}" cy="${c(o.rowH || 2) * rows.length}"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${colW.map(w => `<a:gridCol w="${c(w)}"/>`).join('')}</a:tblGrid>${trs}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
}

// ================= content =================
const shapes = [];
const B = (t) => para(t, { kind: 'dot', sz: 30, b: true });          // main-section content: 30 pt, bold (template)
const BN = (t) => para(t, { kind: 'num', sz: 30, b: true });
const R = (t, z) => para(t, { kind: 'dot', sz: z || 30 });           // sub-section content: 30 pt, regular (template)

// big template frames
shapes.push(sp({ name: 'Main frame', x: 0.13, y: 13.02, w: 99.84, h: 68.09, line: BLACK, lw: 7 }));
shapes.push(sp({ name: 'Bottom frame', x: 0.08, y: 81.1, w: 99.88, h: 18.9, line: BLACK, lw: 7 }));

// ---------- header (template layout) ----------
shapes.push(sp({ name: 'Header band', x: 0.31, y: 0, w: 99.58, h: 13.22, fill: CREAM, line: BROWN, lw: 15 }));
const H = (t, sz, color) => para(t, { algn: 'ctr', sz, b: true, aft: 0, color: color || HEAD_BLUE, font: 'Arial' });
shapes.push(sp({ name: 'Header text', x: 14.5, y: 0.5, w: 84.5, h: 12.2, anchor: 'ctr', ins: [0.1, 0, 0.1, 0], paras: [
  H('D.Y.PATIL COLLEGE OF ENGINEERING, AKURDI, PUNE-44', 54),
  H('Department of Electronics and Telecommunication Engineering', 44),
  H('Academic Year 2026-2027', 44),
  H('Detecting the Breakage of Low Voltage AC Distributed Overhead Conductors and Monitoring System', 40, '0B2E59'),
  H('Project Group ID: 39          Guide: Dr. D. G. Khairnar', 38),
  H('Students: Namrata Bhalerao, Aditya Bhosale, Samyak Bagde', 38)].join('') }));
const logoW = 6.45 * 1.12, logoH = 5.61 * 1.12;
shapes.push(`<p:pic><p:nvPicPr><p:cNvPr id="${id()}" name="College logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2" cstate="print"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr bwMode="auto"><a:xfrm><a:off x="${c(3.2)}" y="${c((13.22 - logoH) / 2)}"/><a:ext cx="${c(logoW)}" cy="${c(logoH)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr></p:pic>`);

// ---------- left column ----------
const LX = 0.27, LW = G.leftW;
shapes.push(sectionBar('Introduction', LX, 13.3, LW, 'Introduction', true));
shapes.push(frame('Introduction box', LX, 15.1, LW, G.introH, [
  B('A broken low-voltage (LV) overhead conductor can stay **live**: high earth resistance keeps the fault current below fuse level, so the utility may not know.'),
  B('Voltage alone cannot prove a break, so the system reports only **“suspected”** faults and **“possible”** sections.'),
  B('**ESP32 + cloud** prototype: three nodes, local isolation and a web dashboard.')].join('')));
const oy = 15.1 + G.introH + 0.3;
shapes.push(sectionBar('Objectives', LX, oy, LW, 'Objectives', true));
shapes.push(frame('Objectives box', LX, oy + 1.8, LW, G.objH, [
  BN('Measure RMS voltage at **Nodes A, B, C**.'),
  BN('Detect **low voltage** and **loss of supply** with configurable limits and time delays.'),
  BN('Estimate the **affected line section** between two nodes.'),
  BN('Isolate locally; report **command** and **feedback** separately.'),
  BN('Show silent nodes as **Stale / Offline**, never as 0 V.'),
  BN('Store an **event history** with CSV export.'),
  BN('Web dashboard with **DEMO** and **LIVE** modes.'),
  BN('Host within **free-plan limits** (₹0).')].join('')));
const my = oy + 1.8 + G.objH + 0.3;
shapes.push(sectionBar('Methodology', LX, my, LW, 'Methodology', true));
const mh = 81.1 - (my + 1.8);
shapes.push(frame('Methodology box', LX, my + 1.8, LW, mh));
const mx = LX + 0.6, mw = LW - 1.2;
let y = my + 1.8 + 0.6;
// Figure 1: architecture
const bwid = [6.0, 8.0, 6.0, 6.0, 6.0], gapw = (mw - bwid.reduce((a, b) => a + b, 0)) / 4;
let bx = mx; const r1 = [];
['Supply', 'Isolation switch', 'Node A', 'Node B', 'Node C'].forEach((t, i) => {
  shapes.push(box('Fig1 ' + t, bx, y, bwid[i], 3.4, [t], { fill: i === 0 ? GREY : i === 1 ? LORANGE : LBLUE }));
  r1.push({ x: bx, w: bwid[i] }); bx += bwid[i] + gapw;
});
for (let i = 0; i < 4; i++) shapes.push(arrow(r1[i].x + r1[i].w, y + 1.7, r1[i + 1].x, y + 1.7));
const cx0 = mx + 2.5, cw0 = mw - 5.0, cy0 = y + 5.6;
shapes.push(box('Fig1 ESP32 controller', cx0, cy0, cw0, 3.4, ['ESP32 controller', 'RMS voltage · local protection · switch'], { fill: 'FFF2CC' }));
[2, 3, 4].forEach(k => { const cx = r1[k].x + r1[k].w / 2; shapes.push(arrow(cx, y + 3.4, cx, cy0, { color: '2E75B6' })); });
shapes.push(arrow(r1[1].x + r1[1].w / 2, y + 3.4, r1[1].x + r1[1].w / 2, cy0, { dash: true, color: '7F7F7F' }));
shapes.push(label('Fig1 note A', mx, y + 3.45, r1[1].x + r1[1].w / 2 - mx - 0.2, 1.9, 'command / feedback', { algn: 'r', i: true, color: '595959' }));
const cly = cy0 + 3.4 + 2.0;
shapes.push(arrow(mx + mw / 2, cy0 + 3.4, mx + mw / 2, cly));
shapes.push(label('Fig1 note B', mx + mw / 2 + 0.5, cy0 + 3.4, mw / 2 - 0.5, 2.0, 'Wi-Fi · HTTPS · JSON report every 5 s', { i: true }));
shapes.push(box('Fig1 cloud', cx0, cly, cw0, 3.4, ['Cloud backend (Cloudflare Worker + D1)', 'check · judge · locate · status · log'], { fill: LGREEN }));
const dy = cly + 3.4 + 1.6;
shapes.push(arrow(mx + mw / 2, cly + 3.4, mx + mw / 2, dy));
shapes.push(box('Fig1 dashboard', cx0, dy, cw0, 3.4, ['Web dashboard (Vercel)', 'status · line diagram · dials · events'], { fill: LBLUE }));
y = dy + 3.4 + 0.2;
shapes.push(caption('Figure 1 caption', mx, y, mw, 'Figure 1: System architecture'));
y += 1.9;
// Figure 2: working sequence (2 x 3)
const g2 = 2.4, fw = (mw - 2 * g2) / 3, fh = G.f2h, fx = i => mx + i * (fw + g2);
const steps = [['1 Measure', 'ESP32 reads RMS voltage at A, B, C'], ['2 Report', 'JSON every 5 s over Wi-Fi / HTTPS'], ['3 Judge nodes', 'Normal, Low, Absent or Stale'],
  ['6 Log and display', 'Event saved; dashboard updates'], ['5 Feeder status', 'One of five statuses'], ['4 Locate section', 'Supply at A, none at B, C: between A and B']];
const fills = [LBLUE, LBLUE, LORANGE, LGREEN, 'FFF2CC', LORANGE];
steps.forEach((s, i) => { const col = i < 3 ? i : 5 - i, row = i < 3 ? 0 : 1; shapes.push(box('Fig2 ' + s[0], fx(col), y + row * (fh + 1.8), fw, fh, s, { fill: fills[i] })); });
shapes.push(arrow(fx(0) + fw, y + fh / 2, fx(1), y + fh / 2)); shapes.push(arrow(fx(1) + fw, y + fh / 2, fx(2), y + fh / 2));
shapes.push(arrow(fx(2) + fw / 2, y + fh, fx(2) + fw / 2, y + fh + 1.8));
const by = y + fh + 1.8 + fh / 2;
shapes.push(arrow(fx(2), by, fx(1) + fw, by)); shapes.push(arrow(fx(1), by, fx(0) + fw, by));
y += 2 * fh + 1.8 + 0.2;
shapes.push(caption('Figure 2 caption', mx, y, mw, 'Figure 2: Working sequence'));

// ---------- right column: RESULTS ----------
const RX = LX + LW + 0.4, RW = 99.97 - RX;
shapes.push(sp({ name: 'Results frame', x: RX - 0.05, y: 13.0, w: RW + 0.05, h: 68.1, line: BLACK, lw: 7 }));
shapes.push(sectionBar('Results (simulation)', RX, 13.22, RW, 'Results (simulation)', false));
const sx = RX + 0.45, sw = RW - 0.9, tabW = 36;
let ry = 15.7;
shapes.push(subHeading('Status sub-heading', sx, ry, tabW, 'Implementation and test status'));
ry += 2.02;
const t1 = [['Item', 'Status'],
['Detection, section estimate, event log, dashboard', 'Done: 170 automated tests and 18 simulated scenarios pass'],
['Demo mode (browser simulator, 5 test buttons)', 'Done and tested'],
['Cloud backend (Cloudflare Worker + D1)', 'Deployed; device-key setup and live telemetry tests pending'],
['Dashboard on Vercel', 'Deployed (LIVE / DEMO); real-data test pending'],
['ESP32 firmware', 'Core logic tested on a PC; board code not yet compiled or run on hardware'],
['Sensors, switch, calibration, real thresholds', 'Hardware team: pending'],
['Real-device end-to-end test', 'Not yet performed']];
shapes.push(table('Table 1', sx, ry, [25, sw - 25], t1, { rowH: G.t1rowH, boldFirstCol: true }));
ry += G.t1H + 0.2;
shapes.push(caption('Table 1 caption', sx, ry, sw, 'Table 1: Implementation and test status'));
ry += 2.1;
shapes.push(subHeading('Statuses sub-heading', sx, ry, tabW, 'How a fault is reported'));
ry += 2.02;
const t2 = [['Status', 'Meaning'],
['NORMAL', 'All nodes have valid, normal readings'],
['FAULT SUSPECTED', 'Low voltage or a suspected interruption has persisted long enough'],
['ISOLATION PENDING', 'Shutdown commanded, but the switch feedback does not yet confirm it'],
['ISOLATED', 'Shutdown commanded and feedback confirms the switch is open'],
['DEGRADED / UNKNOWN', 'Data missing or stale; state cannot be judged (not a fault claim)']];
shapes.push(table('Table 2', sx, ry, [25, sw - 25], t2, { rowH: G.t2rowH, boldFirstCol: true }));
ry += G.t2H + 0.2;
shapes.push(caption('Table 2 caption', sx, ry, sw, 'Table 2: Feeder statuses shown on the dashboard'));
ry += 2.1;
shapes.push(subHeading('Section sub-heading', sx, ry, tabW, 'Section estimation rule'));
ry += 2.02;
// Figure 3: section estimation illustration
const f3y = ry + 0.5, bw3 = 8.8, bh3 = 5.0, gp = 3.0;
const nodes = [['Supply', 'present', GREY], ['Node A', 'supply present', 'D8EAD3'], ['Node B', 'no supply', 'F4CCCC'], ['Node C', 'no supply', 'F4CCCC']];
const xs = [0, 1, 2, 3].map(i => sx + i * (bw3 + gp));
nodes.forEach((n, i) => shapes.push(box('Fig3 ' + n[0], xs[i], f3y, bw3, bh3, [n[0], n[1]], { fill: n[2] })));
for (let i = 0; i < 3; i++) shapes.push(arrow(xs[i] + bw3, f3y + bh3 / 2, xs[i + 1], f3y + bh3 / 2, i === 1 ? { color: 'C00000', dash: true } : {}));
shapes.push(label('Fig3 cross', xs[1] + bw3 + 0.2, f3y + 0.1, gp - 0.4, 2.2, '✕', { algn: 'ctr', sz: 40, b: true, color: 'C00000' }));
const rbx = xs[3] + bw3 + gp + 0.4;
shapes.push(box('Fig3 result', rbx, f3y, sx + sw - rbx, bh3, ['Result', 'Possible interruption between Node A and Node B (estimate)'], { fill: 'FFF2CC', sz: 26 }));
ry = f3y + bh3 + 0.3;
shapes.push(caption('Figure 3 caption', sx, ry, sw, 'Figure 3: Section estimation (illustrated)'));
ry += 1.9;
shapes.push(sp({ name: 'Section notes', x: sx, y: ry, w: sw, h: 81.1 - ry - 0.3, ins: [0.3, 0.1, 0.3, 0.1], paras: [
  R('Middle node without valid data, or a contradictory pattern: **“Location uncertain”**.'),
  R('No node has supply: a source outage and a fault before Node A look the same, so **no section is named**.'),
  R('Isolation is shown as **Command** (Not requested / Command issued) and **Feedback** (Confirmed open / Not confirmed / Unavailable).')].join('') }));

// ---------- bottom row (template geometry) ----------
shapes.push(sectionBar('Conclusions', 0.12, 81.26, 44.76, 'Conclusions', false));
shapes.push(frame('Conclusions box', 0.12, 83.33, 44.77, 16.68, [
  B('**Software complete:** detection, section estimate, event log and dashboard pass 170 tests and 18 simulated scenarios.'),
  B('Cloud backend and dashboard are deployed; **hardware integration and real-device tests are pending**.'),
  B('Only “suspected” faults are reported; no accuracy or response-time figures are claimed.'),
  B('Protection stays on the ESP32; the website only displays and never operates a switch. Hosting costs ₹0 on free plans.'),
  B('No automatic reclosing and no remote switching: after a trip the switch stays open until the **local reset button** is used.'),
  B('**Future scope:** exact pole-span location, on-node machine learning, predictive maintenance, SCADA integration, LoRa mesh.')].join('')));
shapes.push(sectionBar('References / Publications', 45.34, 81.27, 54.63, 'References/Publications', false));
const refs = [
  '[1] “Reliable Broken Conductor Fault Detection for Low Voltage Interconnected Distribution Lines,” IEEE Xplore, 2020.',
  '[2] “Broken Conductor Detection in Low Voltage Network Using TT Transform,” IEEE Xplore, 2023.',
  '[3] “Development of Open (Broken) Conductor Detection System for High Resistivity Areas,” IEEE Xplore, 2018.',
  '[4] “Broken Conductor Detection for Overhead Line Distribution System,” IEEE Xplore, 2011.',
  '[5] “Conductor Break Detection in Distribution System through Negative Sequence Voltage,” Ingeniería Energética, vol. 42, no. 3, 2021.',
  '[6] “Detection and Isolation of Broken Conductors in Power Systems,” Schweitzer Engineering Laboratories, Inc.',
  '[7] B. Chandan et al., “An IoT-Based Transmission Line Fault Monitoring System,” LNEE vol. 1227, Springer, 2024.',
  '[8] S. Ebron, D. L. Lubkeman and M. White, “A Neural Network Approach to the Detection of Incipient Faults on Power Distribution Feeders,” IEEE Trans. Power Del., vol. 5, no. 2, 1990.',
  '[9] IEEE Std C37.230, “IEEE Guide for Protective Relay Applications to Distribution Lines.”',
  '[10] Smart India Hackathon, Problem Statement SIH25063, Kerala State Electricity Board Ltd.',
  '[11] Central Electricity Authority, “Measures relating to Safety and Electric Supply” Regulations, India.'];
shapes.push(frame('References box', 45.34, 83.38, 54.63, 16.63, refs.map(t => para(t, { sz: G.refSz, aft: 350, algn: 'l' })).join(''), { ins: [0.5, 0.25, 0.4, 0.1] }));

// ---------- assemble ----------
const slide = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
fs.writeFileSync(path.join(OUT, 'ppt/slides/slide1.xml'), slide);
console.log('poster built (template size 100x100 cm); shapes:', shapes.length);
