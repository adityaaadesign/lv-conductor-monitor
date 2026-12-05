const fs=require('fs');let s=fs.readFileSync('build_poster2.cjs','utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,70)); s=s.split(a).join(b); }
rep("const f3y = ry + 0.5, bw3 = 9.5, bh3 = 4.2, gp = (sw - 5 * bw3) / 4;","const f3y = ry + 0.5, bw3 = 8.8, bh3 = 4.6, gp = 3.0;");
rep("const rbx = xs[3] + bw3 + gp;","const rbx = xs[3] + bw3 + gp + 0.4;");
rep("['Result', 'possible interruption between Node A and Node B (estimate)'], { fill: 'FFF2CC', sz: 24 }","['Result', 'Possible interruption between Node A and Node B (estimate)'], { fill: 'FFF2CC', sz: 26 }");
rep("f3y + 0.2, gp - 0.4, 1.6, '\u2715'","f3y + 0.1, gp - 0.4, 2.2, '\u2715'");
rep("R('Middle node without valid data, or a contradictory pattern: **“Location uncertain”**.', 28),","R('Middle node without valid data, or a contradictory pattern: **“Location uncertain”**.'),");
rep("so **no section is named**.', 28),","so **no section is named**.'),");
rep("(Confirmed open / Not confirmed / Unavailable).', 28)]","(Confirmed open / Not confirmed / Unavailable).')]");
rep("  B('Only “suspected” faults are reported; no accuracy or response-time figures are claimed.'),","  B('Only “suspected” faults are reported; no accuracy or response-time figures are claimed.'),\n  B('Protection stays on the ESP32; the website only displays and never operates a switch. Hosting costs ₹0 on free plans.'),");
fs.writeFileSync('build_poster2.cjs',s);
