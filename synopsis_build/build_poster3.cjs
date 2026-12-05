// Poster built on the college template's own slide (100 x 100 cm), layout, colours and font sizes.
const fs = require('fs'), path = require('path');
const TPL = process.env.TPL, OUT = process.env.OUT;
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(TPL, OUT, { recursive: true });
const G = JSON.parse(fs.readFileSync(path.join(__dirname, 'poster3_layout.json'), 'utf8'));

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

// ================= content (landscape: 100 x 70.7 cm) =================
const shapes = [];
const B = (t) => para(t, { kind: 'dot', sz: 30, b: true });
const BN = (t) => para(t, { kind: 'num', sz: 30, b: true });
const R = (t, z) => para(t, { kind: 'dot', sz: z || 30 });

// template frames (re-proportioned for landscape)
shapes.push(sp({ name: 'Main frame', x: 0.13, y: G.mainY - 0.2, w: 99.84, h: G.mainH + 0.2, line: BLACK, lw: 7 }));
shapes.push(sp({ name: 'Bottom frame', x: 0.08, y: G.botY - 0.15, w: 99.88, h: G.botH + 0.2, line: BLACK, lw: 7 }));

// ---------- header ----------
shapes.push(sp({ name: 'Header band', x: 0.31, y: 0, w: 99.58, h: G.headH, fill: CREAM, line: BROWN, lw: 15 }));
const H = (t, sz, color) => para(t, { algn: 'ctr', sz, b: true, aft: 0, color: color || HEAD_BLUE, font: 'Arial' });
shapes.push(sp({ name: 'Header text', x: 14.5, y: 0.4, w: 84.5, h: G.headH - 0.8, anchor: 'ctr', ins: [0.1, 0, 0.1, 0], paras: [
  H('D.Y.PATIL COLLEGE OF ENGINEERING, AKURDI, PUNE-44', 50),
  H('Department of Electronics and Telecommunication Engineering', 42),
  H('Academic Year 2026-2027', 42),
  H('Detecting the Breakage of Low Voltage AC Distributed Overhead Conductors and Monitoring System', 38, '0B2E59'),
  H('Project Group ID: 39          Guide: Dr. D. G. Khairnar', 36),
  H('Students: Namrata Bhalerao, Aditya Bhosale, Samyak Bagde', 36)].join('') }));
const logoH = 5.6, logoW = logoH * 2322094 / 2018965;
shapes.push(`<p:pic><p:nvPicPr><p:cNvPr id="${id()}" name="College logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2" cstate="print"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr bwMode="auto"><a:xfrm><a:off x="${c(3.2)}" y="${c((G.headH - logoH) / 2)}"/><a:ext cx="${c(logoW)}" cy="${c(logoH)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr></p:pic>`);

// ---------- column 1: INTRODUCTION + OBJECTIVES ----------
const m0 = G.mainY, mEnd = G.mainY + G.mainH;
const L1x = 0.27, L1w = G.c1w;
shapes.push(sectionBar('Introduction', L1x, m0, L1w, 'Introduction', true));
shapes.push(frame('Introduction box', L1x, m0 + 1.8, L1w, G.introH, [
  B('A broken low-voltage (LV) overhead conductor can stay **live**: high earth resistance keeps the fault current below fuse level, so the utility may not know.'),
  B('Voltage alone cannot prove a break, so only **“suspected”** faults and **“possible”** sections are reported.'),
  B('**ESP32 + cloud** prototype: three nodes, local isolation, web dashboard.'),
  B('**Problem statement:** design a low-cost system that monitors voltage at several points of an LV line, detects a suspected break or loss of supply, estimates the affected section and supports local isolation, without showing missing or simulated data as real.')].join('')));
const oy = m0 + 1.8 + G.introH + 0.3;
shapes.push(sectionBar('Objectives', L1x, oy, L1w, 'Objectives', true));
shapes.push(frame('Objectives box', L1x, oy + 1.8, L1w, mEnd - (oy + 1.8), [
  BN('Measure RMS voltage at **Nodes A, B, C**.'),
  BN('Detect **low voltage** and **loss of supply** with configurable limits and time delays.'),
  BN('Estimate the **affected line section**.'),
  BN('Isolate locally; report **command** and **feedback** separately.'),
  BN('Show silent nodes as **Stale / Offline**, never as 0 V.'),
  BN('Store an **event history** (CSV export).'),
  BN('Web dashboard: **DEMO** and **LIVE** modes.'),
  BN('Host within **free-plan limits** (₹0).')].join('')));

// ---------- column 2: METHODOLOGY ----------
const M = { x: L1x + L1w + 0.4, w: G.c2w };
shapes.push(frame('Methodology box', M.x, m0, M.w, G.mainH));
shapes.push(sectionBar('Methodology', M.x, m0, M.w, 'Methodology', true));
const mx = M.x + 0.5, mw = M.w - 1.0;
let y = m0 + 1.8 + 0.5;
// Figure 1
const bwid = [5.2, 7.4, 5.2, 5.2, 5.2], gapw = (mw - bwid.reduce((a, b) => a + b, 0)) / 4;
let bx = mx; const r1 = [];
['Supply', 'Isolation switch', 'Node A', 'Node B', 'Node C'].forEach((t, i) => {
  shapes.push(box('Fig1 ' + t, bx, y, bwid[i], 4.0, [t], { fill: i === 0 ? GREY : i === 1 ? LORANGE : LBLUE, sz: G.diagSz }));
  r1.push({ x: bx, w: bwid[i] }); bx += bwid[i] + gapw;
});
for (let i = 0; i < 4; i++) shapes.push(arrow(r1[i].x + r1[i].w, y + 2.0, r1[i + 1].x, y + 2.0));
const cx0 = mx + 1.5, cw0 = mw - 3.0, cy0 = y + 6.2;
shapes.push(box('Fig1 ESP32 controller', cx0, cy0, cw0, 4.0, ['ESP32 controller', 'RMS voltage · local protection'], { fill: 'FFF2CC', sz: G.diagSz }));
[2, 3, 4].forEach(k => { const cx = r1[k].x + r1[k].w / 2; shapes.push(arrow(cx, y + 4.0, cx, cy0, { color: '2E75B6' })); });
shapes.push(arrow(r1[1].x + r1[1].w / 2, y + 4.0, r1[1].x + r1[1].w / 2, cy0, { dash: true, color: '7F7F7F' }));
shapes.push(label('Fig1 note A', mx, y + 4.0, r1[1].x + r1[1].w / 2 - mx - 0.2, 2.2, 'command / feedback', { algn: 'r', i: true, color: '595959', sz: G.diagSz - 4 }));
const cly = cy0 + 4.0 + 2.2;
shapes.push(arrow(mx + mw / 2, cy0 + 4.0, mx + mw / 2, cly));
shapes.push(label('Fig1 note B', mx + mw / 2 + 0.5, cy0 + 4.0, mw / 2 - 0.5, 2.2, 'Wi-Fi · HTTPS · JSON / 5 s', { i: true, sz: G.diagSz - 4 }));
shapes.push(box('Fig1 cloud', cx0, cly, cw0, 4.0, ['Cloud backend (Cloudflare + D1)', 'check · judge · locate · log'], { fill: LGREEN, sz: G.diagSz }));
const dy = cly + 4.0 + 1.8;
shapes.push(arrow(mx + mw / 2, cly + 4.0, mx + mw / 2, dy));
shapes.push(box('Fig1 dashboard', cx0, dy, cw0, 4.0, ['Web dashboard (Vercel)', 'status · diagram · dials · events'], { fill: LBLUE, sz: G.diagSz }));
y = dy + 4.0 + 0.2;
shapes.push(caption('Figure 1 caption', mx, y, mw, 'Figure 1: System architecture'));
y += 1.9;
// Figure 2
const g2 = 2.2, fw = (mw - 2 * g2) / 3, fh = G.f2h, fx = i => mx + i * (fw + g2);
const steps = [['1 Measure', 'ESP32 reads RMS voltage at A, B, C'], ['2 Report', 'JSON every 5 s, Wi-Fi / HTTPS'], ['3 Judge nodes', 'Normal, Low, Absent or Stale'],
  ['6 Log, display', 'Event saved; dashboard updates'], ['5 Status', 'One of five statuses'], ['4 Locate', 'Supply at A, none at B, C: between A and B']];
const fills = [LBLUE, LBLUE, LORANGE, LGREEN, 'FFF2CC', LORANGE];
steps.forEach((s, i) => { const col = i < 3 ? i : 5 - i, row = i < 3 ? 0 : 1; shapes.push(box('Fig2 ' + s[0], fx(col), y + row * (fh + 1.7), fw, fh, s, { fill: fills[i], sz: G.diagSz - 2 })); });
shapes.push(arrow(fx(0) + fw, y + fh / 2, fx(1), y + fh / 2)); shapes.push(arrow(fx(1) + fw, y + fh / 2, fx(2), y + fh / 2));
shapes.push(arrow(fx(2) + fw / 2, y + fh, fx(2) + fw / 2, y + fh + 1.7));
const by = y + fh + 1.7 + fh / 2;
shapes.push(arrow(fx(2), by, fx(1) + fw, by)); shapes.push(arrow(fx(1), by, fx(0) + fw, by));
y += 2 * fh + 1.7 + 0.2;
shapes.push(caption('Figure 2 caption', mx, y, mw, 'Figure 2: Working sequence'));

// ---------- column 3: RESULTS ----------
const RX = M.x + M.w + 0.4, RW = 99.97 - RX;
shapes.push(sp({ name: 'Results frame', x: RX - 0.05, y: m0 - 0.2, w: RW + 0.05, h: G.mainH + 0.2, line: BLACK, lw: 7 }));
shapes.push(sectionBar('Results (simulation)', RX, m0 - 0.1, RW, 'Results (simulation)', false));
const sub = (RW - 1.2 - 0.4) / 2, s1x = RX + 0.45, s2x = s1x + sub + 0.4;
// left sub-column: Table 1
let ry = m0 + 2.0;
shapes.push(subHeading('Status sub-heading', s1x, ry, sub, 'Implementation status'));
ry += 2.02;
const t1 = [['Item', 'Status'],
['Detection, section estimate, event log, dashboard', 'Done: 170 tests and 18 simulated scenarios pass'],
['Demo mode (simulator, 5 test buttons)', 'Done and tested'],
['Cloud backend (Cloudflare Worker + D1)', 'Deployed; live telemetry tests pending'],
['Dashboard on Vercel', 'Deployed; real-data test pending'],
['ESP32 firmware', 'Core logic tested on a PC; board code not yet run'],
['Sensors, switch, calibration', 'Hardware team: pending'],
['Real-device test', 'Not yet performed']];
shapes.push(table('Table 1', s1x, ry, [sub * 0.46, sub * 0.54], t1, { rowH: G.t1rowH, boldFirstCol: true, sz: G.tblSz }));
ry += G.t1H + 0.2;
shapes.push(caption('Table 1 caption', s1x, ry, sub, 'Table 1: Implementation status'));
// right sub-column: Table 2 + Figure 3
let qy = m0 + 2.0;
shapes.push(subHeading('Fault reporting sub-heading', s2x, qy, sub, 'Fault reporting'));
qy += 2.02;
const t2 = [['Status', 'Meaning'],
['NORMAL', 'All nodes valid and normal'],
['FAULT SUSPECTED', 'Low voltage or suspected interruption persists'],
['ISOLATION PENDING', 'Shutdown commanded, feedback not yet confirmed'],
['ISOLATED', 'Commanded and feedback confirms open'],
['DEGRADED / UNKNOWN', 'Data missing or stale; not a fault claim']];
shapes.push(table('Table 2', s2x, qy, [sub * 0.42, sub * 0.58], t2, { rowH: G.t2rowH, boldFirstCol: true, sz: 26 }));
qy += G.t2H + 0.2;
shapes.push(caption('Table 2 caption', s2x, qy, sub, 'Table 2: Feeder statuses'));
qy += 1.9;
shapes.push(subHeading('Section sub-heading', s2x, qy, sub, 'Section estimation'));
qy += 2.02;
// Figure 3: 2 rows
const bw3 = (sub - 3 * 1.6) / 4, bh3 = 4.4;
const nodes = [['Supply', 'present', GREY], ['Node A', 'supply', 'D8EAD3'], ['Node B', 'none', 'F4CCCC'], ['Node C', 'none', 'F4CCCC']];
const xs3 = [0, 1, 2, 3].map(i => s2x + i * (bw3 + 1.6));
nodes.forEach((n, i) => shapes.push(box('Fig3 ' + n[0], xs3[i], qy + 0.4, bw3, bh3, [n[0], n[1]], { fill: n[2], sz: 24 })));
for (let i = 0; i < 3; i++) shapes.push(arrow(xs3[i] + bw3, qy + 0.4 + bh3 / 2, xs3[i + 1], qy + 0.4 + bh3 / 2, i === 1 ? { color: 'C00000', dash: true } : {}));
shapes.push(label('Fig3 cross', xs3[1] + bw3, qy - 0.3, 1.6, 1.6, '✕', { algn: 'ctr', sz: 36, b: true, color: 'C00000' }));
shapes.push(box('Fig3 result', s2x, qy + 0.4 + bh3 + 0.5, sub, 4.4, ['Possible interruption between Node A and Node B (estimate)'], { fill: 'FFF2CC', sz: 26 }));
qy += 0.4 + bh3 + 0.5 + 4.4 + 0.2;
shapes.push(caption('Figure 3 caption', s2x, qy, sub, 'Figure 3: Section estimation'));
// notes under Table 1 (left sub-column)
const ny = ry + 1.9;
shapes.push(sp({ name: 'Results notes', x: s1x, y: ny, w: sub, h: mEnd - ny - 0.2, ins: [0.2, 0.1, 0.2, 0.1], paras: [
  R('Middle node without valid data, or contradictory pattern: **“Location uncertain”**.', 26),
  R('No node has supply: **no section is named**.', 26),
  R('Isolation: **Command** and **Feedback** are shown separately.', 26)].join('') }));

// ---------- bottom row ----------
const bY = G.botY;
shapes.push(sectionBar('Conclusions', 0.12, bY, 44.76, 'Conclusions', false));
shapes.push(frame('Conclusions box', 0.12, bY + 2.07, 44.77, G.botH - 2.07 + 0.05, [
  B('**Software complete:** detection, section estimate, event log and dashboard pass 170 tests and 18 simulated scenarios.'),
  B('Cloud backend and dashboard deployed; **hardware and real-device tests pending**. No accuracy or response-time figures are claimed.'),
  B('Only “suspected” faults and “possible” sections are reported; no automatic reclosing or remote switching; the website only displays. Hosting costs ₹0.'),
  B('**Future scope:** exact pole-span location, on-node ML, predictive maintenance, SCADA integration, LoRa mesh.')].join('')));
shapes.push(sectionBar('References / Publications', 45.34, bY, 54.63, 'References/Publications', false));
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
shapes.push(frame('References box', 45.34, bY + 2.07, 54.63, G.botH - 2.07 + 0.05, refs.map(t => para(t, { sz: G.refSz, aft: 150, algn: 'l' })).join(''), { ins: [0.5, 0.2, 0.4, 0.1] }));

// ---------- assemble ----------
const slide = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
fs.writeFileSync(path.join(OUT, 'ppt/slides/slide1.xml'), slide);
// landscape slide: 100 cm wide, same proportion as A3 landscape (1 : 1.414)
const pp = path.join(OUT, 'ppt/presentation.xml');
let pres = fs.readFileSync(pp, 'utf8');
pres = pres.replace(/<p:sldSz[^>]*\/>/, `<p:sldSz cx="36004500" cy="${Math.round(36004500 / Math.SQRT2)}"/>`);
fs.writeFileSync(pp, pres);
console.log('landscape poster built; shapes:', shapes.length);
