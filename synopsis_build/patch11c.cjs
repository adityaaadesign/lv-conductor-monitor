const fs=require('fs');let s=fs.readFileSync('content11.js','utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,60)); s=s.split(a).join(b); }
// intro
rep("The service checks each report, judges every node (normal, low voltage, no supply or no valid data), estimates which section has a suspected interruption by comparing neighbouring nodes, records separately whether a shutdown was commanded and whether the switch feedback confirms it, and keeps an event history. A web dashboard shows the result in plain language.","The service judges every node (normal, low voltage, no supply or no valid data), estimates the section with a suspected interruption by comparing neighbouring nodes, records separately whether a shutdown was commanded and whether the switch feedback confirms it, and keeps an event history shown on a web dashboard.");
rep("three nodes, one isolation switch; voltage-based detection and section estimation; event log, dashboard, simulator.'","three nodes, one isolation switch; voltage-based detection, section estimation, event log, dashboard, simulator.'");
rep("automatic reclosing or remote switching (the switch stays open until the local reset button is used).'","automatic reclosing or remote switching (local reset button only).'");
rep("body += H2('1.3 Design Principle: Honesty About What Voltage Proves');","body += H2('1.3 Design Principle');");
// lit survey: shorten table
rep("  ['Restoration may need a crew visit.', 'No automatic reclosing: the switch stays open until the local reset button is used.']\n","");
rep("'Voltage-based indicators (undervoltage, sudden rate of voltage change, negative-sequence voltage) can be more useful than current magnitude for detecting conductor breaks.'","'Voltage-based indicators (undervoltage, rate of voltage change, negative-sequence voltage) can beat current magnitude for detecting breaks.'");
rep("Substation-only monitoring may not show which section broke; current-based detection can fail for a high-resistance break; and the reviewed voltage-based or distributed approaches are limited by simulation-only validation, expensive hardware, or alerts without isolation. The gap is the lack of","Substation-only monitoring may not show which section broke, current-based detection can fail for a high-resistance break, and the reviewed voltage-based approaches are limited by simulation-only validation, expensive hardware, or alerts without isolation. The gap is the lack of");
// methodology
const a=s.indexOf("// 5 METHODOLOGY"), b=s.indexOf("// 6 HARDWARE");
s=s.slice(0,a)+`// 5 METHODOLOGY
body += H1(5, 'Proposed Methodology', 'sec5');
body += P('Nodes A, B and C lie along the test feeder after the supply and isolation switch; the ESP32 controller reads them, decides on isolation locally and reports to the cloud every 5 s. DEMO mode runs the same logic in the browser on a simulated line.', { after: 20 });
body += img('rId101', 'Figure 1', 'System architecture of the proposed monitoring system', 7000, 520 / 1000);
body += caption('Figure 1: Block diagram of the proposed system');
body += H2('5.1 Working Sequence');
body += numbered([
  '**Measure:** the ESP32 measures RMS voltage at each node and decides isolation locally.',
  '**Report:** a JSON report goes out every 5 s with a device key (wrong keys are rejected).',
  '**Judge nodes:** Normal, Low or Absent with hysteresis and persistence times; Stale Data then Offline when silent; never 0 V.',
  '**Locate:** supply at A but none at B and C: between A and B; otherwise “Location uncertain”.',
  '**Status:** one of five statuses; ISOLATED only when feedback confirms the switch is open.',
  '**Log and display:** one event per problem is saved; the dashboard updates.']);
body += H2('5.2 Demonstration, Testing and Work Plan');
body += table([1700, 4939, 3000], [
  ['Period', 'Planned work', 'Status'],
  ['Oct 2026', 'Literature study; simulation; detection limits', 'Done (limits are placeholders)'],
  ['Nov–Dec 2026', 'Components, PCB, procurement; firmware (sampling, RMS, local protection)', 'Hardware pending; core logic tested on a PC'],
  ['Jan 2027', 'Wi-Fi/HTTPS link, backend, dashboard; Review-2', 'Deployed; live tests pending'],
  ['Feb–Apr 2027', 'Three-node scaled lab feeder with lamp loads on an isolated, current-limited supply (safety procedure approved by the guide); isolation testing; evaluation; Review-3', 'Pending']
], { sz: 19 });

`+s.slice(b);
fs.writeFileSync('content11.js',s);
let bb=fs.readFileSync('build11.cjs','utf8');
const x=bb.indexOf('// ---------- content (condensed');const e=bb.indexOf('// ---------- assemble document.xml from template ----------');
bb=bb.slice(0,x)+s+'\n'+bb.slice(e);
fs.writeFileSync('build11.cjs',bb);
