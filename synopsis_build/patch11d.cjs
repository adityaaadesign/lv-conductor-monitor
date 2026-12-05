const fs=require('fs');let s=fs.readFileSync('content11.js','utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,60)); s=s.split(a).join(b); }
rep("body += P('Nodes A, B and C lie along the test feeder after the supply and isolation switch; the ESP32 controller reads them, decides on isolation locally and reports to the cloud every 5 s. DEMO mode runs the same logic in the browser on a simulated line.', { after: 20 });","body += P('The ESP32 controller reads Nodes A, B and C, decides on isolation locally and reports to the cloud every 5 s; DEMO mode runs the same logic in the browser.', { after: 20 });");
rep("System architecture of the proposed monitoring system', 7000,","System architecture of the proposed monitoring system', 6500,");
rep("  '**Status:** one of five statuses; ISOLATED only when feedback confirms the switch is open.',\n  '**Log and display:** one event per problem is saved; the dashboard updates.']);","  '**Status and log:** one of five statuses (ISOLATED only when feedback confirms open); one event per problem is saved and shown on the dashboard.']);");
rep("'Three-node scaled lab feeder with lamp loads on an isolated, current-limited supply (safety procedure approved by the guide); isolation testing; evaluation; Review-3'","'Three-node scaled lab feeder (lamp loads, isolated current-limited supply, guide-approved safety procedure); isolation testing; Review-3'");
rep("], { sz: 19 });\n\n// 6 HARDWARE","], { sz: 18 });\n\n// 6 HARDWARE");
fs.writeFileSync('content11.js',s);
let bb=fs.readFileSync('build11.cjs','utf8');
const x=bb.indexOf('// ---------- content (condensed');const e=bb.indexOf('// ---------- assemble document.xml from template ----------');
bb=bb.slice(0,x)+s+'\n'+bb.slice(e);fs.writeFileSync('build11.cjs',bb);
