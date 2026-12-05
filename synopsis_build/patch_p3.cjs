const fs = require('fs'); let s = fs.readFileSync('poster3_content.js', 'utf8');
function rep(a, b) { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 70)); s = s.split(a).join(b); }
// header text a bit larger
rep("H('D.Y.PATIL COLLEGE OF ENGINEERING, AKURDI, PUNE-44', 48)", "H('D.Y.PATIL COLLEGE OF ENGINEERING, AKURDI, PUNE-44', 50)");
rep("H('Department of Electronics and Telecommunication Engineering', 40)", "H('Department of Electronics and Telecommunication Engineering', 42)");
rep("H('Academic Year 2026-2027', 40)", "H('Academic Year 2026-2027', 42)");
rep("Monitoring System', 36, '0B2E59')", "Monitoring System', 38, '0B2E59')");
rep("Guide: Dr. D. G. Khairnar', 34)", "Guide: Dr. D. G. Khairnar', 36)");
rep("Samyak Bagde', 34)", "Samyak Bagde', 36)");
rep("const logoH = 4.6,", "const logoH = 5.6,");
// introduction: add problem statement
rep("  B('**ESP32 + cloud** prototype: three nodes, local isolation, web dashboard.')].join('')));",
  "  B('**ESP32 + cloud** prototype: three nodes, local isolation, web dashboard.'),\n  B('**Problem statement:** design a low-cost system that monitors voltage at several points of an LV line, detects a suspected break or loss of supply, estimates the affected section and supports local isolation, without showing missing or simulated data as real.')].join('')));");
// figure 1 geometry (taller boxes for 30 pt text)
rep("shapes.push(box('Fig1 ' + t, bx, y, bwid[i], 3.4,", "shapes.push(box('Fig1 ' + t, bx, y, bwid[i], 4.0,");
rep("shapes.push(arrow(r1[i].x + r1[i].w, y + 1.7, r1[i + 1].x, y + 1.7));", "shapes.push(arrow(r1[i].x + r1[i].w, y + 2.0, r1[i + 1].x, y + 2.0));");
rep("cy0 = y + 5.5;", "cy0 = y + 6.2;");
rep("y + 3.4", "y + 4.0");
rep("cw0, 3.4, ['ESP32 controller'", "cw0, 4.0, ['ESP32 controller'");
rep("cy0 + 3.4", "cy0 + 4.0");
rep("const cly = cy0 + 4.0 + 2.0;", "const cly = cy0 + 4.0 + 2.2;");
rep("cw0, 3.4, ['Cloud backend", "cw0, 4.0, ['Cloud backend");
rep("const dy = cly + 4.0 + 1.6;", "const dy = cly + 4.0 + 1.8;");
rep("cw0, 3.4, ['Web dashboard", "cw0, 4.0, ['Web dashboard");
rep("mw / 2 - 0.5, 2.0, 'Wi-Fi", "mw / 2 - 0.5, 2.2, 'Wi-Fi");
rep("y + 4.0, r1[1].x + r1[1].w / 2 - mx - 0.2, 2.0, 'command / feedback'", "y + 4.0, r1[1].x + r1[1].w / 2 - mx - 0.2, 2.2, 'command / feedback'");
// conclusions: extra bullet
rep("  B('No automatic reclosing or remote switching; the website only displays. Hosting costs ₹0.'),", "  B('Only “suspected” faults and “possible” sections are reported; no automatic reclosing or remote switching; the website only displays. Hosting costs ₹0.'),");
fs.writeFileSync('poster3_content.js', s);
let h = fs.readFileSync('build_poster3.cjs', 'utf8');
const a = h.indexOf('// ================= content');
fs.writeFileSync('build_poster3.cjs', h.slice(0, a) + s);
