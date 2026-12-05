const fs = require('fs'); let s = fs.readFileSync('build_poster.cjs', 'utf8');
function rep(a, b) { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 70)); s = s.split(a).join(b); }
// font sizes from layout
rep("const dot = (t) => para(t, { kind: 'dot', sz: 20 });", "const dot = (t, z) => para(t, { kind: 'dot', sz: z || G.bodySz });");
rep("const num = (t) => para(t, { kind: 'num', sz: 20 });", "const num = (t) => para(t, { kind: 'num', sz: G.bodySz });");
// header
rep("{ algn: 'ctr', sz: 26, b: true, aft: 0, color: HEAD_BLUE, font: 'Arial' }),\n  para('Department", "{ algn: 'ctr', sz: 24, b: true, aft: 0, color: HEAD_BLUE, font: 'Arial' }),\n  para('Department");
rep("Academic Year 2026-2027', { algn: 'ctr', sz: 20,", "Academic Year 2026-2027', { algn: 'ctr', sz: 18,");
rep("Monitoring System', { algn: 'ctr', sz: 26,", "Monitoring System', { algn: 'ctr', sz: 22,");
rep("Khairnar', { algn: 'ctr', sz: 18,", "Khairnar', { algn: 'ctr', sz: 16,");
rep("Samyak Bagde', { algn: 'ctr', sz: 18,", "Samyak Bagde', { algn: 'ctr', sz: 16,");
// diagram sizes
rep("{ algn: 'ctr', sz: o.sz || 16, b: i === 0", "{ algn: 'ctr', sz: o.sz || G.diagSz, b: i === 0");
rep("sz: o.sz || 16, i: o.i, aft: 0, color: o.color || '1F3864'", "sz: o.sz || G.diagSz, i: o.i, aft: 0, color: o.color || '1F3864'");
s = s.split(", sz: 16 }));").join(", sz: G.diagSz }));");
s = s.split("{ fill, sz: 16 }").join("{ fill, sz: G.diagSz }");
s = s.split("sz: 16 }));").join("sz: G.diagSz }));");
s = s.split("{ fill: 'FFF2CC', sz: 16 }").join("{ fill: 'FFF2CC', sz: G.diagSz }");
s = s.split("{ fill: LGREEN, sz: 16 }").join("{ fill: LGREEN, sz: G.diagSz }");
s = s.split("{ fill: LBLUE, sz: 16 }").join("{ fill: LBLUE, sz: G.diagSz }");
s = s.split("{ fill: fills[i], sz: 16 }").join("{ fill: fills[i], sz: G.diagSz }");
// fig1 geometry
rep("const ctrlX = f1.x + 1.0, ctrlW = f1.w - 2.0, ctrlY = f1.y0 + 2.2;", "const ctrlX = f1.x + 0.8, ctrlW = f1.w - 1.6, ctrlY = f1.y0 + 1.95;");
rep("shapes.push(box('Fig1 ESP32 controller', ctrlX, ctrlY, ctrlW, 1.55,", "shapes.push(box('Fig1 ESP32 controller', ctrlX, ctrlY, ctrlW, 1.4,");
rep("f1.y0 + 1.25, row1[1].x + row1[1].w / 2 - f1.x - 0.1, 0.9, 'command / feedback', { algn: 'r', sz: 14,", "f1.y0 + 1.2, row1[1].x + row1[1].w / 2 - f1.x - 0.1, 0.7, 'command / feedback', { algn: 'r', sz: 13,");
rep("const cloudY = ctrlY + 2.35;", "const cloudY = ctrlY + 1.4 + 0.75;");
rep("shapes.push(arrow(f1.x + f1.w / 2, ctrlY + 1.55, f1.x + f1.w / 2, cloudY));", "shapes.push(arrow(f1.x + f1.w / 2, ctrlY + 1.4, f1.x + f1.w / 2, cloudY));");
rep("shapes.push(label('Fig1 link note', f1.x + f1.w / 2 + 0.2, ctrlY + 1.6, f1.w / 2, 0.75, 'Wi-Fi · HTTPS · JSON report every 5 s', { sz: 16, i: true }));", "shapes.push(label('Fig1 link note', f1.x + f1.w / 2 + 0.2, ctrlY + 1.4, f1.w / 2 - 0.2, 0.75, 'Wi-Fi · HTTPS · JSON every 5 s', { sz: G.diagSz, i: true }));");
rep("ctrlW, 1.25, ['Cloud backend", "ctrlW, 1.3, ['Cloud backend");
rep("const dashY = cloudY + 1.25 + 0.55;\nshapes.push(arrow(f1.x + f1.w / 2, cloudY + 1.25, f1.x + f1.w / 2, dashY));", "const dashY = cloudY + 1.3 + 0.5;\nshapes.push(arrow(f1.x + f1.w / 2, cloudY + 1.3, f1.x + f1.w / 2, dashY));");
rep("ctrlW, 1.25, ['Web dashboard", "ctrlW, 1.3, ['Web dashboard");
rep("y = dashY + 1.25 + 0.1;", "y = dashY + 1.3 + 0.1;");
rep("['ESP32 controller', 'RMS voltage · local protection · drives switch']", "['ESP32 controller', 'RMS voltage · local protection · switch']");
rep("['Cloud backend (Cloudflare Worker + D1)', 'check · judge nodes · locate · status · log']", "['Cloud backend (Cloudflare Worker + D1)', 'check · judge · locate · status · log']");
rep("['Web dashboard (Vercel)', 'status · line diagram · voltage dials · events']", "['Web dashboard (Vercel)', 'status · line diagram · dials · events']");
// fig2 texts
rep(`const steps = [
  ['1 Measure', 'ESP32 reads RMS voltage at Nodes A, B, C'],
  ['2 Report', 'JSON report every 5 s over Wi-Fi / HTTPS'],
  ['3 Check and judge', 'Validate report; each node Normal, Low, Absent, Stale'],
  ['6 Log and display', 'One event saved; dashboard updates'],
  ['5 Feeder status', 'One of five statuses; command and feedback shown apart'],
  ['4 Locate section', 'Supply at A, none at B, C: between A and B, else “uncertain”']
];`, `const steps = [
  ['1 Measure', 'ESP32 reads RMS voltage at A, B, C'],
  ['2 Report', 'JSON every 5 s over Wi-Fi / HTTPS'],
  ['3 Judge nodes', 'Normal, Low, Absent or Stale'],
  ['6 Log, display', 'Event saved; dashboard updates'],
  ['5 Status', 'One of five; command and feedback apart'],
  ['4 Locate', 'Supply at A, none at B, C: between A and B']
];`);
// results table + notes sizes
rep("{ sz: 16, rowH: G.t1rowH, boldFirstCol: true }", "{ sz: G.tblSz, rowH: G.t1rowH, boldFirstCol: true }");
rep("const rb = [dot('Statuses: **NORMAL, FAULT SUSPECTED, ISOLATION PENDING, ISOLATED, DEGRADED / UNKNOWN**.'),\ndot('**ISOLATED** appears only when switch feedback confirms open.'),\ndot('No accuracy or response-time figures are claimed.')].join('');", "const rb = [dot('Statuses: **NORMAL, FAULT SUSPECTED, ISOLATION PENDING, ISOLATED, DEGRADED / UNKNOWN**.', G.noteSz),\ndot('**ISOLATED** only when switch feedback confirms open.', G.noteSz),\ndot('No accuracy or response-time figures are claimed.', G.noteSz)].join('');");
// conclusions
rep("dot('**Software complete:** detection, section estimate, event log and dashboard pass 170 tests and 18 simulated scenarios.'),", "dot('**Software complete:** 170 tests and 18 simulated scenarios pass.'),");
// intro / objectives text
rep("dot('A broken low-voltage overhead conductor can stay **live**: high earth resistance limits the fault current below fuse level.'),\n  dot('Voltage alone cannot prove a break, so only **“suspected”** faults and **“possible”** line sections are reported.'),\n  dot('Low-cost **ESP32 + cloud** prototype with three nodes, local isolation and a web dashboard.')", "dot('A broken LV overhead conductor can stay **live**; high earth resistance keeps fault current below fuse level.'),\n  dot('Voltage alone cannot prove a break, so only **“suspected”** faults are reported.'),\n  dot('**ESP32 + cloud** prototype: three nodes, local isolation, web dashboard.')");
rep("num('Show missing data as **Stale / Offline**, never as 0 V.'),\n  num('Keep an **event history**; DEMO / LIVE dashboard on ₹0 hosting.')", "num('Show missing data as **Stale / Offline**, never 0 V.'),\n  num('Keep an **event history**; DEMO / LIVE dashboard, ₹0 hosting.')");
fs.writeFileSync('build_poster.cjs', s);
