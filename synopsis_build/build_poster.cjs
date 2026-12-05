// Builds the A3 (landscape) project poster by reusing the college template package
// (theme, master, logo) and writing a new slide1.xml with native, editable shapes.
const fs = require('fs'), path = require('path');
const TPL = process.env.TPL, OUT = process.env.OUT;
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(TPL, OUT, { recursive: true });

const c = v => Math.round(v * 360000);            // cm -> EMU
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let nid = 10; const id = () => nid++;

// template palette (resolved from the template's theme colours)
const GREEN = '76923C', BLUE = '8DB3E2', MAROON = '632523', HEAD_BLUE = '0070C0',
  CREAM = 'EBF1DE', BROWN = '974806', LBLUE = 'DCE6F2', LGREEN = 'EBF1DE', LORANGE = 'FDE9D9', GREY = 'F2F2F2', BLACK = '000000';

// ---------- text helpers ----------
function runs(text, o = {}) {
  const out = [];
  for (const part of text.split(/(\*\*[^*]+\*\*)/)) {
    if (!part) continue;
    const bold = part.startsWith('**');
    const t = bold ? part.slice(2, -2) : part;
    out.push(rPr(t, { ...o, b: o.b || bold }));
  }
  return out.join('');
}
function rPr(t, o) {
  const font = o.font || 'Times New Roman';
  return `<a:r><a:rPr lang="en-US" sz="${Math.round((o.sz || 20) * 100)}" b="${o.b ? 1 : 0}" i="${o.i ? 1 : 0}" dirty="0"><a:solidFill><a:srgbClr val="${o.color || BLACK}"/></a:solidFill><a:latin typeface="${font}"/><a:cs typeface="${font}"/></a:rPr><a:t>${esc(t)}</a:t></a:r>`;
}
// paragraph: kind = 'dot' | 'num' | null
function para(text, o = {}) {
  const algn = o.algn || 'just';
  const aft = o.aft === undefined ? 600 : o.aft;
  let bu = '<a:buNone/>', marL = 0, ind = 0;
  if (o.kind === 'dot') { marL = 182880; ind = -182880; bu = '<a:buFont typeface="Arial"/><a:buChar char="&#8226;"/>'; }
  if (o.kind === 'num') { marL = 342900; ind = -342900; bu = '<a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicPeriod"/>'; }
  return `<a:p><a:pPr marL="${marL}" indent="${ind}" algn="${algn}"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc><a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="${aft}"/></a:spcAft>${bu}</a:pPr>${runs(text, o)}</a:p>`;
}
// ---------- shapes ----------
function sp({ name, x, y, w, h, fill, line, lw = 1.5, geom = 'rect', paras = '', anchor = 't', ins = [0.2, 0.1, 0.2, 0.1], dash, adj }) {
  const f = fill ? `<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill>` : '<a:noFill/>';
  const l = line ? `<a:ln w="${Math.round(lw * 12700)}"><a:solidFill><a:srgbClr val="${line}"/></a:solidFill>${dash ? '<a:prstDash val="dash"/>' : ''}</a:ln>` : '<a:ln><a:noFill/></a:ln>';
  const av = adj !== undefined ? `<a:avLst><a:gd name="adj" fmla="val ${adj}"/></a:avLst>` : '<a:avLst/>';
  const body = paras || '<a:p><a:endParaRPr lang="en-US"/></a:p>';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id()}" name="${esc(name)}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${c(x)}" y="${c(y)}"/><a:ext cx="${c(w)}" cy="${c(h)}"/></a:xfrm><a:prstGeom prst="${geom}">${av}</a:prstGeom>${f}${l}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${c(ins[0])}" tIns="${c(ins[1])}" rIns="${c(ins[2])}" bIns="${c(ins[3])}" anchor="${anchor}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${body}</p:txBody></p:sp>`;
}
function arrow(x1, y1, x2, y2, o = {}) {
  const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
  const flip = `${x2 < x1 ? ' flipH="1"' : ''}${y2 < y1 ? ' flipV="1"' : ''}`;
  return `<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="${id()}" name="${o.name || 'Arrow'}"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm${flip}><a:off x="${c(x)}" y="${c(y)}"/><a:ext cx="${c(w)}" cy="${c(h)}"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="${Math.round((o.lw || 2.25) * 12700)}"><a:solidFill><a:srgbClr val="${o.color || '1F3864'}"/></a:solidFill>${o.dash ? '<a:prstDash val="dash"/>' : ''}${o.noHead ? '' : '<a:tailEnd type="triangle" w="med" len="med"/>'}</a:ln></p:spPr></p:cxnSp>`;
}
// diagram box with centred text
function box(name, x, y, w, h, lines, o = {}) {
  const ps = lines.map((t, i) => para(t, { algn: 'ctr', sz: o.sz || G.diagSz, b: i === 0 && o.boldFirst !== false, aft: 0, color: o.color || BLACK })).join('');
  return sp({ name, x, y, w, h, fill: o.fill || LBLUE, line: o.line || '1F3864', lw: 1.5, geom: 'roundRect', adj: 12000, paras: ps, anchor: 'ctr', ins: [0.1, 0.05, 0.1, 0.05] });
}
function label(name, x, y, w, h, text, o = {}) {
  return sp({ name, x, y, w, h, paras: para(text, { algn: o.algn || 'l', sz: o.sz || G.diagSz, i: o.i, aft: 0, color: o.color || '1F3864', b: o.b }), anchor: 'ctr', ins: [0.05, 0, 0.05, 0] });
}
// section header bar and framed content box
function sectionBar(name, x, y, w, text, kind) {
  const green = kind === 'green';
  return sp({ name: name + ' heading', x, y, w, h: 1.0, fill: green ? GREEN : BLUE, line: BLACK, lw: 2, anchor: 'ctr', ins: [0.1, 0, 0.1, 0],
    paras: para(text.toUpperCase(), { algn: 'ctr', sz: 20, b: true, aft: 0, color: green ? 'FFFFFF' : MAROON }) });
}
function frame(name, x, y, w, h, paras = '') {
  return sp({ name, x, y, w, h, line: BLACK, lw: 2, paras, anchor: 't', ins: [0.25, 1.2, 0.25, 0.1] });
}
function subHeading(name, x, y, w, text) {
  return sp({ name, x, y, w, h: 0.9, fill: BLUE, line: BLACK, lw: 1.5, anchor: 'ctr', ins: [0.1, 0, 0.1, 0], paras: para(text, { algn: 'ctr', sz: 20, b: true, aft: 0 }) });
}
function caption(name, x, y, w, text, h = 0.8) {
  return sp({ name, x, y, w, h, anchor: 'ctr', ins: [0.05, 0, 0.05, 0], paras: para(text, { algn: 'ctr', sz: 20, b: true, aft: 0, font: 'Arial' }) });
}
// native table
function table(name, x, y, colW, rows, o = {}) {
  const sz = o.sz || 16, W = colW.reduce((a, b) => a + b, 0);
  const ln = (tag, wpt = 1) => `<a:${tag} w="${Math.round(wpt * 12700)}"><a:solidFill><a:srgbClr val="${BLACK}"/></a:solidFill></a:${tag}>`;
  const trs = rows.map((r, ri) => {
    const hdr = ri === 0;
    const tcs = r.map((t, ci) => {
      const fill = hdr ? BLUE : (ri % 2 === 0 ? LBLUE : 'FFFFFF');
      return `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>${para(t, { algn: hdr ? 'ctr' : 'l', sz, b: hdr || (ci === 0 && o.boldFirstCol), aft: 0 })}</a:txBody><a:tcPr marL="${c(0.15)}" marR="${c(0.15)}" marT="${c(0.08)}" marB="${c(0.08)}" anchor="ctr">${ln('lnL')}${ln('lnR')}${ln('lnT')}${ln('lnB')}<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill></a:tcPr></a:tc>`;
    }).join('');
    return `<a:tr h="${c(o.rowH || 0.8)}">${tcs}</a:tr>`;
  }).join('');
  return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${id()}" name="${esc(name)}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr><p:xfrm><a:off x="${c(x)}" y="${c(y)}"/><a:ext cx="${c(W)}" cy="${c(o.rowH || 0.8) * rows.length}"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${colW.map(w => `<a:gridCol w="${c(w)}"/>`).join('')}</a:tblGrid>${trs}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`;
}

// ---------- page geometry (A3 landscape 42 x 29.7 cm) ----------
const PW = 42.0, PH = 29.7;
const G = JSON.parse(fs.readFileSync(path.join(__dirname, 'poster_layout.json'), 'utf8'));
const { headH, mainY, mainH, botY, botH, c1x, c1w, c2x, c2w, c3x, c3w, introH, concW } = G;
const shapes = [];

// outer frame
shapes.push(sp({ name: 'Poster frame', x: 0.1, y: 0.1, w: PW - 0.2, h: PH - 0.2, line: BLACK, lw: 3.5 }));

// ---------- header ----------
shapes.push(sp({ name: 'Header band', x: 0.15, y: 0.15, w: PW - 0.3, h: headH, fill: CREAM, line: BROWN, lw: 6 }));
const hdrParas = [
  para('D.Y.PATIL COLLEGE OF ENGINEERING, AKURDI, PUNE-44', { algn: 'ctr', sz: 24, b: true, aft: 0, color: HEAD_BLUE, font: 'Arial' }),
  para('Department of Electronics and Telecommunication Engineering   |   Academic Year 2026-2027', { algn: 'ctr', sz: 18, b: true, aft: 0, color: HEAD_BLUE, font: 'Arial' }),
  para('Detecting the Breakage of Low Voltage AC Distributed Overhead Conductors and Monitoring System', { algn: 'ctr', sz: 22, b: true, aft: 0, color: '0B2E59', font: 'Arial' }),
  para('Project Group ID: 39   |   Project Guide: Dr. D. G. Khairnar', { algn: 'ctr', sz: 16, b: true, aft: 0, color: HEAD_BLUE, font: 'Arial' }),
  para('Students: Namrata Bhalerao, Aditya Bhosale, Samyak Bagde', { algn: 'ctr', sz: 16, b: true, aft: 0, color: HEAD_BLUE, font: 'Arial' })
].join('');
shapes.push(sp({ name: 'Header text', x: 5.4, y: 0.25, w: PW - 10.8, h: headH - 0.2, paras: hdrParas, anchor: 'ctr', ins: [0.1, 0, 0.1, 0] }));
const logoH = 3.9, logoW = logoH * 2322094 / 2018965;
const logo = `<p:pic><p:nvPicPr><p:cNvPr id="${id()}" name="College logo"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2" cstate="print"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr bwMode="auto"><a:xfrm><a:off x="${c(0.8)}" y="${c(0.15 + (headH - logoH) / 2)}"/><a:ext cx="${c(logoW)}" cy="${c(logoH)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr></p:pic>`;
shapes.push(logo);

// ---------- column 1: INTRODUCTION + OBJECTIVES ----------
const dot = (t, z) => para(t, { kind: 'dot', sz: z || G.bodySz });
const num = (t) => para(t, { kind: 'num', sz: G.bodySz });
const L = 0.35; // content inset from frame edge
shapes.push(frame('Introduction box', c1x, mainY, c1w, introH,
  [dot('A broken LV overhead conductor can stay **live**; high earth resistance keeps fault current below fuse level.'),
  dot('Voltage alone cannot prove a break, so only **“suspected”** faults are reported.'),
  dot('**ESP32 + cloud** prototype: three nodes, local isolation, web dashboard.')].join('')));
shapes.push(sectionBar('Introduction', c1x, mainY, c1w, 'Introduction', 'green'));
const obY = mainY + introH + 0.2, obH = mainH - introH - 0.2;
shapes.push(frame('Objectives box', c1x, obY, c1w, obH,
  [num('Measure RMS voltage at **Nodes A, B, C**.'),
  num('Detect **low voltage** and **loss of supply**.'),
  num('Estimate the **affected line section**.'),
  num('Isolate locally; show **command** and **feedback** separately.'),
  num('Show missing data as **Stale / Offline**, never 0 V.'),
  num('Keep an **event history**; DEMO / LIVE dashboard, ₹0 hosting.')].join('')));
shapes.push(sectionBar('Objectives', c1x, obY, c1w, 'Objectives', 'green'));

// ---------- column 2: METHODOLOGY ----------
shapes.push(frame('Methodology box', c2x, mainY, c2w, mainH));
shapes.push(sectionBar('Methodology', c2x, mainY, c2w, 'Methodology', 'green'));
const m = { x: c2x + 0.3, w: c2w - 0.6 };
let y = mainY + 1.15;
shapes.push(subHeading('Architecture sub-heading', m.x, y, m.w, 'System architecture and working sequence'));
y += 1.05;
// --- Figure 1 (native shapes) ---
const f1 = { x: m.x, w: m.w, y0: y };
const bw = [2.4, 3.3, 2.5, 2.5, 2.5], gap = (f1.w - bw.reduce((a, b) => a + b, 0)) / 4;
let bx = f1.x; const row1 = [];
['Supply', 'Isolation switch', 'Node A', 'Node B', 'Node C'].forEach((t, i) => {
  const fill = i === 0 ? GREY : i === 1 ? LORANGE : LBLUE;
  shapes.push(box('Fig1 ' + t, bx, f1.y0, bw[i], 1.4, [t], { fill, sz: G.diagSz }));
  row1.push({ x: bx, w: bw[i] }); bx += bw[i] + gap;
});
for (let i = 0; i < 4; i++) shapes.push(arrow(row1[i].x + row1[i].w, f1.y0 + 0.7, row1[i + 1].x, f1.y0 + 0.7));
const ctrlX = f1.x + 0.8, ctrlW = f1.w - 1.6, ctrlY = f1.y0 + 2.1;
shapes.push(box('Fig1 ESP32 controller', ctrlX, ctrlY, ctrlW, 1.4, ['ESP32 controller', 'RMS voltage · local protection · switch'], { fill: 'FFF2CC', sz: G.diagSz }));
['2', '3', '4'].forEach((_, k) => { const cx = row1[k + 2].x + row1[k + 2].w / 2; shapes.push(arrow(cx, f1.y0 + 1.4, cx, ctrlY, { color: '2E75B6' })); });
shapes.push(arrow(row1[1].x + row1[1].w / 2, f1.y0 + 1.4, row1[1].x + row1[1].w / 2, ctrlY, { dash: true, color: '7F7F7F' }));
shapes.push(label('Fig1 switch note', f1.x, f1.y0 + 1.4, row1[1].x + row1[1].w / 2 - f1.x - 0.1, 0.7, 'command / feedback', { algn: 'r', sz: 13, i: true, color: '595959' }));
const cloudY = ctrlY + 1.4 + 0.75;
shapes.push(arrow(f1.x + f1.w / 2, ctrlY + 1.4, f1.x + f1.w / 2, cloudY));
shapes.push(label('Fig1 link note', f1.x + f1.w / 2 + 0.2, ctrlY + 1.4, f1.w / 2 - 0.2, 0.75, 'Wi-Fi · HTTPS · JSON every 5 s', { sz: G.diagSz, i: true }));
shapes.push(box('Fig1 cloud', ctrlX, cloudY, ctrlW, 1.3, ['Cloud backend (Cloudflare Worker + D1)', 'check · judge · locate · status · log'], { fill: LGREEN, sz: G.diagSz }));
const dashY = cloudY + 1.3 + 0.5;
shapes.push(arrow(f1.x + f1.w / 2, cloudY + 1.3, f1.x + f1.w / 2, dashY));
shapes.push(box('Fig1 dashboard', ctrlX, dashY, ctrlW, 1.3, ['Web dashboard (Vercel)', 'status · line diagram · dials · events'], { fill: LBLUE, sz: G.diagSz }));
y = dashY + 1.3 + 0.1;
shapes.push(caption('Figure 1 caption', m.x, y, m.w, 'Figure 1: System architecture'));
y += 0.95;
// --- Figure 2: working sequence ---
const fw = (m.w - 2 * 0.5) / 3, fh = G.f2h, fx = i => m.x + i * (fw + 0.5);
const steps = [
  ['1 Measure', 'ESP32 reads RMS voltage at A, B, C'],
  ['2 Report', 'JSON every 5 s, Wi-Fi / HTTPS'],
  ['3 Judge nodes', 'Normal, Low, Absent or Stale'],
  ['6 Log, display', 'Event saved; dashboard updates'],
  ['5 Status', 'One of five statuses'],
  ['4 Locate', 'Supply at A, none at B, C: A–B']
];
const fills = [LBLUE, LBLUE, LORANGE, LGREEN, 'FFF2CC', LORANGE];
steps.forEach((s, i) => {
  const col = i < 3 ? i : 5 - i, row = i < 3 ? 0 : 1;
  shapes.push(box('Fig2 ' + s[0], fx(col), y + row * (fh + 0.55), fw, fh, s, { fill: fills[i], sz: G.diagSz }));
});
const ay = y + fh / 2;
shapes.push(arrow(fx(0) + fw, ay, fx(1), ay)); shapes.push(arrow(fx(1) + fw, ay, fx(2), ay));
shapes.push(arrow(fx(2) + fw / 2, y + fh, fx(2) + fw / 2, y + fh + 0.55));
const by = y + fh + 0.55 + fh / 2;
shapes.push(arrow(fx(2), by, fx(1) + fw, by)); shapes.push(arrow(fx(1), by, fx(0) + fw, by));
y += 2 * fh + 0.55 + 0.1;
shapes.push(caption('Figure 2 caption', m.x, y, m.w, 'Figure 2: Working sequence'));

// ---------- column 3: RESULTS ----------
shapes.push(frame('Results box', c3x, mainY, c3w, mainH));
shapes.push(sectionBar('Results', c3x, mainY, c3w, 'Results (simulation)', 'blue'));
const r = { x: c3x + 0.3, w: c3w - 0.6 };
let ry = mainY + 1.15;
shapes.push(subHeading('Status sub-heading', r.x, ry, r.w, 'Implementation and test status'));
ry += 1.05;
const rows = [['Item', 'Status'],
['Core software', 'Done; 170 tests and 18 simulated scenarios pass'],
['Cloud backend and dashboard', 'Deployed; live-data tests pending'],
['ESP32 firmware', 'Core logic tested on a PC; board code not yet run'],
['Sensors, switch, calibration', 'Hardware team: pending'],
['Real-device test', 'Not yet performed']];
shapes.push(table('Table 1', r.x, ry, [4.9, r.w - 4.9], rows, { sz: G.tblSz, rowH: G.t1rowH, boldFirstCol: true }));
ry += G.t1H + 0.15;
shapes.push(caption('Table 1 caption', r.x, ry, r.w, 'Table 1: Project status'));
ry += 0.95;
const rbA = { algn: 'l' };
const rb = [dot('Statuses: **NORMAL, FAULT SUSPECTED, ISOLATION PENDING, ISOLATED, DEGRADED / UNKNOWN**.', G.noteSz).replace('algn="just"', 'algn="l"'),
dot('**ISOLATED** only when switch feedback confirms open.', G.noteSz).replace('algn="just"', 'algn="l"'),
dot('No accuracy or response-time figures are claimed.', G.noteSz).replace('algn="just"', 'algn="l"')].join('');
shapes.push(sp({ name: 'Results notes', x: r.x, y: ry, w: r.w, h: mainY + mainH - ry - 0.15, paras: rb, ins: [0.1, 0.05, 0.1, 0.05] }));

// ---------- bottom row: CONCLUSIONS + REFERENCES ----------
shapes.push(frame('Conclusions box', c1x, botY, concW, botH,
  [dot('**Software complete:** 170 tests and 18 simulated scenarios pass.'),
  dot('Cloud backend and dashboard deployed; **hardware and real-device tests pending**.'),
  dot('No accuracy or response-time figures are claimed; voltage alone cannot prove a physical break.')].join('')));
shapes.push(sectionBar('Conclusions', c1x, botY, concW, 'Conclusions', 'blue'));
const rx = c1x + concW + 0.2, rw = 41.7 - rx;
const refs = [
  '[1] Reliable Broken Conductor Fault Detection for Low Voltage Interconnected Distribution Lines, IEEE, 2020.',
  '[2] Broken Conductor Detection in Low Voltage Network Using TT Transform, IEEE, 2023.',
  '[3] Development of Open (Broken) Conductor Detection System for High Resistivity Areas, IEEE, 2018.',
  '[4] Broken Conductor Detection for Overhead Line Distribution System, IEEE, 2011.',
  '[5] Conductor Break Detection in Distribution System through Negative Sequence Voltage, Ingeniería Energética, vol. 42, no. 3, 2021.',
  '[6] Detection and Isolation of Broken Conductors in Power Systems, Schweitzer Engineering Laboratories, Inc.',
  '[7] B. Chandan et al., An IoT-Based Transmission Line Fault Monitoring System, LNEE vol. 1227, Springer, 2024.',
  '[8] S. Ebron, D. L. Lubkeman and M. White, A Neural Network Approach to the Detection of Incipient Faults on Power Distribution Feeders, IEEE Trans. Power Del., vol. 5, no. 2, 1990.',
  '[9] IEEE Std C37.230, IEEE Guide for Protective Relay Applications to Distribution Lines.',
  '[10] Smart India Hackathon, Problem Statement SIH25063, Kerala State Electricity Board Ltd.',
  '[11] Central Electricity Authority, Measures relating to Safety and Electric Supply Regulations, India.'
];
const groups = [refs.slice(0, 4), refs.slice(4, 7), refs.slice(7)];
const cw3 = (rw - 0.5 - 2 * 0.35) / 3;
shapes.push(sp({ name: 'References box', x: rx, y: botY, w: rw, h: botH, line: BLACK, lw: 2 }));
groups.forEach((g, k) => shapes.push(sp({ name: 'References column ' + (k + 1), x: rx + 0.25 + k * (cw3 + 0.35), y: botY + 1.15, w: cw3, h: botH - 1.25, paras: g.map(t => para(t, { sz: G.refSz, aft: 100, algn: 'l' })).join(''), ins: [0.05, 0.05, 0.05, 0.05] })));
shapes.push(sectionBar('References / Publications', rx, botY, rw, 'References / Publications', 'blue'));

// ---------- assemble slide ----------
const slide = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${shapes.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
fs.writeFileSync(path.join(OUT, 'ppt/slides/slide1.xml'), slide);

// slide size: true A3 landscape
const pp = path.join(OUT, 'ppt/presentation.xml');
let pres = fs.readFileSync(pp, 'utf8');
pres = pres.replace(/<p:sldSz[^>]*\/>/, `<p:sldSz cx="${c(PW)}" cy="${c(PH)}"/>`);
fs.writeFileSync(pp, pres);
console.log('poster built; shapes:', shapes.length);
