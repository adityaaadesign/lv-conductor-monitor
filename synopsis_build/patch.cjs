const fs=require('fs');let s=fs.readFileSync('build.cjs','utf8');
function rep(a,b){ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,60)); s=s.replace(a,b); }
// keep tables together
rep('<w:keepNext w:val="0"/><w:spacing w:before="50"','${ri < rows.length - 1 ? \'<w:keepNext/>\' : \'\'}<w:spacing w:before="50"');
// lit survey trims
rep("They cover broken-conductor detection on low-voltage and distribution lines [1]–[5], detection and isolation of broken conductors in power systems [6], IoT-based fault monitoring [7], detection of incipient faults on distribution feeders [8], protective relay applications on distribution lines [9], the problem statement issued by the utility [10] and electrical safety regulations [11].","They cover broken-conductor detection [1]–[5], detection and isolation of broken conductors [6], IoT-based fault monitoring [7], incipient fault detection on feeders [8], protective relaying on distribution lines [9], the utility’s problem statement [10] and safety regulations [11].");
rep("The project is an engineering combination of established techniques, not a claim that every individual technique is newly invented. The intended contribution is to combine voltage-based detection, neighbouring-node comparison, local isolation with separate command and feedback reporting, and a plain-language dashboard, in a low-cost prototype suitable for LV feeders.","The project is an engineering combination of established techniques, not a claim that each technique is new. The intended contribution is to combine voltage-based detection, neighbouring-node comparison, local isolation with separate command and feedback reporting, and a plain-language dashboard in a low-cost prototype for LV feeders.");
// hardware compaction
rep("The hardware of the prototype is listed below with its role and the tentative cost for the three-node scaled laboratory prototype. Costs are approximate, based on indicative retail prices and not on final vendor quotations. Quantities are those listed at Review-1 and will be revised by the hardware team to match the final node arrangement.","The hardware of the three-node scaled laboratory prototype is listed below with its role and tentative cost. Costs are approximate, based on indicative retail prices and not on final vendor quotations. Quantities are those listed at Review-1 and will be revised by the hardware team to match the final node arrangement.");
rep("'230 V to 5 V, Li-ion, supercapacitor; powers the node electronics independently of the monitored line'","'230 V to 5 V, Li-ion, supercapacitor; keeps node electronics independent of the monitored line'");
rep("'Connectors, MOV, TVS, fuses, etc. Cloud hosting costs ₹0 on the free plans'","'Connectors, MOV, TVS, fuses, etc. (cloud hosting: ₹0)'");
rep("].map((r, i, a) => i === a.length - 1 ? r : r));","], { sz: 20 });");
const a=s.indexOf("body += H2('6.1 Other Hardware Items');"); const b=s.indexOf("// 7 SOFTWARE");
s=s.slice(0,a)+`body += H2('6.1 Other Hardware Items');
body += bullets([
  '**Reset button:** a local button on the controller; there is no remote reset.',
  '**Test supply and protection:** an isolated, current-limited supply with fuses and an enclosure, built and supervised as the project guide requires.',
  '**To be confirmed:** the switch-feedback arrangement (auxiliary contact, voltage sense or not fitted), and the isolation and calibration methods for voltage sensing.']);
body += P('Review-1 estimated that at volume the bill of materials per node could fall to approximately ₹2,500–₹3,000; this is an estimate, not a supplier quotation or an achieved production cost.', { before: 80 });

`+s.slice(b);
// software tables smaller
rep("  ['ESP32 firmware skeleton', 'Measurement, RMS calculation, local protection logic and reporting; the core logic is tested on a PC, and the board code is not yet compiled or tested on hardware']\n]);","  ['ESP32 firmware skeleton', 'Measurement, RMS calculation, local protection logic and reporting; the core logic is tested on a PC, and the board code is not yet compiled or tested on hardware']\n], { sz: 20 });");
rep("  ['Testing', 'Automated tests (170) and 18 simulated scenarios', 'Behaviour verified without hardware']\n]);","  ['Testing', 'Automated tests (170) and 18 simulated scenarios', 'Behaviour verified without hardware']\n], { sz: 20 });");
// references tighter, signature
rep('w:after="100" w:line="300" w:lineRule="auto"/><w:ind w:left="567"','w:after="60" w:line="276" w:lineRule="auto"/><w:ind w:left="567"');
rep("body += P('', { after: 480, line: 240 });","body += P('', { after: 240, line: 240 });");
fs.writeFileSync('build.cjs',s);
