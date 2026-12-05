const fs=require('fs');let s=fs.readFileSync('content11.js','utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,60)); s=s.split(a).join(b); }
// intro further
rep(" Detecting this needs voltage measured at several points along the line, not only protection at the source.","");
rep(" Simulated readings are always labelled and kept separate from real data.","");
rep("body += H2('1.3 Design Principle: Honesty About What Voltage Can Prove');","body += H2('1.3 Design Principle: Honesty About What Voltage Proves');");
// lit survey
rep("Eleven documents (1990–2024) were reviewed, covering broken-conductor detection [1]–[5], detection and isolation of broken conductors [6], IoT-based fault monitoring [7], incipient fault detection on feeders [8], protective relaying [9], the utility’s problem statement [10] and safety regulations [11].","Eleven documents (1990–2024) were reviewed [1]–[11], covering broken-conductor detection and isolation, IoT-based fault monitoring, protective relaying, the utility’s problem statement and safety regulations.");
rep("  'Distributed measurements along a feeder are needed to identify the affected section.',\n","");
rep("'Some utility-grade schemes are too expensive for widespread use on LV feeders, and some low-cost IoT systems give alerts without automatic isolation or section localisation.'","'Distributed measurements along a feeder are needed to find the affected section; utility-grade schemes are too costly for LV feeders, and some low-cost IoT systems give alerts without isolation or localisation.'");
// methodology rewrite
const a=s.indexOf("// 5 METHODOLOGY"), b=s.indexOf("// 6 HARDWARE");
s=s.slice(0,a)+`// 5 METHODOLOGY
body += H1(5, 'Proposed Methodology', 'sec5');
body += P('Voltage-sensing nodes A, B and C lie along the test feeder, downstream of the supply and the isolation switch. A central ESP32 controller reads them, decides on isolation locally and reports to the cloud backend every 5 seconds. In DEMO mode the same logic runs in the browser on a simulated line.', { after: 20 });
body += img('rId101', 'Figure 1', 'System architecture of the proposed monitoring system', 7600, 520 / 1000);
body += caption('Figure 1: Block diagram of the proposed system');
body += H2('5.1 Working Sequence');
body += numbered([
  '**Measure:** the ESP32 measures RMS voltage at each node and takes the local isolation decision.',
  '**Report:** a JSON report (voltages, validity, switch state) goes out every 5 s with a device key; wrong keys are rejected.',
  '**Judge each node:** invalid readings are never turned into 0 V; Normal, Low or Absent uses hysteresis and persistence times; no valid reading for a set time gives Stale Data, then Offline.',
  '**Locate:** supply at A but none at B and C means an interruption between A and B; a contradictory pattern gives “Location uncertain”; with no supply anywhere no section is named.',
  '**Status:** NORMAL, FAULT SUSPECTED, ISOLATION PENDING, ISOLATED or DEGRADED / UNKNOWN; ISOLATED only when commanded and feedback confirms open.',
  '**Log and display:** one event per problem is saved (CSV export) and the dashboard updates.']);
body += H2('5.2 Demonstration, Testing and Work Plan');
body += table([1700, 4939, 3000], [
  ['Period', 'Planned work', 'Status'],
  ['Oct 2026', 'Literature study; simulation; detection limits', 'Done (limits are placeholders)'],
  ['Nov 2026', 'Component selection, schematic, PCB, procurement', 'Hardware team: pending'],
  ['Dec 2026', 'Firmware: sampling, RMS, local protection; bench test', 'Core logic tested on a PC'],
  ['Jan 2027', 'Wi-Fi/HTTPS link, backend, dashboard; Review-2', 'Deployed; live tests pending'],
  ['Feb–Apr 2027', 'Three-node scaled feeder with lamp loads on an isolated, current-limited supply (safety procedure approved by the guide); isolation testing; evaluation; Review-3', 'Pending']
], { sz: 19 });

`+s.slice(b);
// software
rep("body += H2('7.2 Technology Used');","body += H2('7.2 Technology Used (ESP32 programming tool and PCB software to be confirmed)');");
rep("body += P('Requirements: a computer able to run Node.js, free Cloudflare and Vercel accounts, a web browser and an ESP32 programming environment. The ESP32 programming tool and PCB design software are to be confirmed.', { before: 60 });\n","");
fs.writeFileSync('content11.js',s);
let bb=fs.readFileSync('build11.cjs','utf8');
const x=bb.indexOf('// ---------- content (condensed');const e=bb.indexOf('// ---------- assemble document.xml from template ----------');
bb=bb.slice(0,x)+s+'\n'+bb.slice(e);
bb=bb.replace("path.join(HERE, 'fig1.png'), path.join(OUT, 'word/media/fig1.png')","path.join(HERE, 'fig1b.png'), path.join(OUT, 'word/media/fig1.png')");
fs.writeFileSync('build11.cjs',bb);
