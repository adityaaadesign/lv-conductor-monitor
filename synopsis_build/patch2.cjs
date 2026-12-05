const fs = require('fs'); let s = fs.readFileSync('build_poster.cjs', 'utf8');
function rep(a, b) { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 80)); s = s.split(a).join(b); }
// single sub-heading for both figures
rep("'System architecture'));\ny += 1.05;", "'System architecture and working sequence'));\ny += 1.05;");
// fig1 row height / widths
rep("const bw = [2.5, 3.3, 2.5, 2.5, 2.5]", "const bw = [2.4, 3.3, 2.5, 2.5, 2.5]");
rep("shapes.push(box('Fig1 ' + t, bx, f1.y0, bw[i], 1.2, [t], { fill, sz: G.diagSz }));", "shapes.push(box('Fig1 ' + t, bx, f1.y0, bw[i], 1.4, [t], { fill, sz: G.diagSz }));");
rep("shapes.push(arrow(row1[i].x + row1[i].w, f1.y0 + 0.6, row1[i + 1].x, f1.y0 + 0.6));", "shapes.push(arrow(row1[i].x + row1[i].w, f1.y0 + 0.7, row1[i + 1].x, f1.y0 + 0.7));");
rep("ctrlY = f1.y0 + 1.95;", "ctrlY = f1.y0 + 2.1;");
rep("shapes.push(arrow(cx, f1.y0 + 1.2, cx, ctrlY, { color: '2E75B6' }));", "shapes.push(arrow(cx, f1.y0 + 1.4, cx, ctrlY, { color: '2E75B6' }));");
rep("shapes.push(arrow(row1[1].x + row1[1].w / 2, f1.y0 + 1.2, row1[1].x + row1[1].w / 2, ctrlY, { dash: true, color: '7F7F7F' }));", "shapes.push(arrow(row1[1].x + row1[1].w / 2, f1.y0 + 1.4, row1[1].x + row1[1].w / 2, ctrlY, { dash: true, color: '7F7F7F' }));");
rep("shapes.push(label('Fig1 switch note', f1.x, f1.y0 + 1.2,", "shapes.push(label('Fig1 switch note', f1.x, f1.y0 + 1.4,");
// remove second sub-heading, tune fig2
rep("y += 0.9;\nshapes.push(subHeading('Sequence sub-heading', m.x, y, m.w, 'Working sequence'));\ny += 1.05;", "y += 0.95;");
rep("const fw = (m.w - 2 * 0.65) / 3, fh = G.f2h, fx = i => m.x + i * (fw + 0.65);", "const fw = (m.w - 2 * 0.5) / 3, fh = G.f2h, fx = i => m.x + i * (fw + 0.5);");
rep("['2 Report', 'JSON every 5 s over Wi-Fi / HTTPS']", "['2 Report', 'JSON every 5 s, Wi-Fi / HTTPS']");
rep("['5 Status', 'One of five; command and feedback apart']", "['5 Status', 'One of five statuses']");
rep("['4 Locate', 'Supply at A, none at B, C: between A and B']", "['4 Locate', 'Supply at A, none at B, C: A–B']");
rep("shapes.push(caption('Figure 2 caption', m.x, y, m.w, 'Figure 2: Working sequence'));", "shapes.push(caption('Figure 2 caption', m.x, y, m.w, 'Figure 2: Working sequence'));");
// table caption position from real height
rep("ry += G.t1H + 0.1;", "ry += G.t1H + 0.15;");
// notes left aligned
rep("const rb = [dot(", "const rbA = { algn: 'l' };\nconst rb = [dot(");
rep("DEGRADED / UNKNOWN**.', G.noteSz),", "DEGRADED / UNKNOWN**.', G.noteSz).replace('algn=\"just\"', 'algn=\"l\"'),");
rep("dot('**ISOLATED** only when switch feedback confirms open.', G.noteSz),", "dot('**ISOLATED** only when switch feedback confirms open.', G.noteSz).replace('algn=\"just\"', 'algn=\"l\"'),");
rep("dot('No accuracy or response-time figures are claimed.', G.noteSz)].join('');", "dot('No accuracy or response-time figures are claimed.', G.noteSz).replace('algn=\"just\"', 'algn=\"l\"')].join('');");
// non-breaking space in "0 V"
rep("never 0 V.'", "never 0 V.'");
// references: three separate text boxes
const a = s.indexOf("const refParas = refs.map");
const b = s.indexOf("shapes.push(sectionBar('References / Publications'");
s = s.slice(0, a) + `const groups = [refs.slice(0, 4), refs.slice(4, 7), refs.slice(7)];
const cw3 = (rw - 0.5 - 2 * 0.35) / 3;
shapes.push(sp({ name: 'References box', x: rx, y: botY, w: rw, h: botH, line: BLACK, lw: 2 }));
groups.forEach((g, k) => shapes.push(sp({ name: 'References column ' + (k + 1), x: rx + 0.25 + k * (cw3 + 0.35), y: botY + 1.15, w: cw3, h: botH - 1.25, paras: g.map(t => para(t, { sz: G.refSz, aft: 300, algn: 'l' })).join(''), ins: [0.05, 0.05, 0.05, 0.05] })));
` + s.slice(b);
fs.writeFileSync('build_poster.cjs', s);
