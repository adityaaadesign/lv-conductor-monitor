# Project Synopsis

> **How to use this file:** it is a ready-to-edit draft. Everything marked **[FILL: …]** is something only your
> team knows (names, guide, sensor model, dates, references). Search for `FILL` and replace each one. Sections
> 8–10 describe the **software** completely; the **hardware** parts are left for your hardware teammate to
> complete – nothing about the hardware has been invented here. Delete this box before submitting.

---

## Title Page

| | |
|---|---|
| **Project title** | Detection of Breakage in Low-Voltage AC Distributed Overhead Conductors |
| **Degree / Branch** | Bachelor of Engineering (B.E.) – Electronics & Telecommunication (ENTC) |
| **Academic year** | [FILL: e.g. 2026–27] |
| **College / University** | [FILL] |
| **Project guide** | [FILL: name, designation] |
| **Co-guide (if any)** | [FILL] |
| **Team members** | [FILL: name – roll no. – responsibility] (software & dashboard: [FILL: your name]; hardware: [FILL: teammate]) |
| **Date of submission** | [FILL] |

---

## 1. Abstract

Low-voltage (LV) overhead distribution lines can break because of storms, falling branches, ageing joints or
vehicle collisions. A conductor that has snapped but is still energised on one side is a serious shock and fire
hazard, and the fault is often discovered only when consumers complain or someone is hurt.

This project develops a **monitoring and early-warning prototype** for a low-voltage AC overhead line. Several
voltage-sensing nodes placed along the line report their readings to a central ESP32 controller. The controller
decides locally, on its own, whether to open an isolation switch. It also sends its measurements over Wi-Fi
(HTTPS) to a cloud service. The service checks every report, judges each node (normal, low voltage, no supply,
or no valid data), **estimates which section of the line has a suspected interruption** by comparing neighbouring
nodes, records separately whether a shutdown was *commanded* and whether the switch feedback *confirms* it, and
stores an event history. A web dashboard shows the result in plain language: a feeder status, a line diagram,
voltage dials for every node and the latest events.

A key design principle is **honesty about what voltage readings can prove**: missing or invalid data is never
treated as 0 V, and the system says "fault *suspected*" and "*possible* interruption between Node A and Node B"
– never "conductor broken". Physical protection stays on the controller; the website only displays and never
operates a switch. The prototype runs on **free-tier services (₹0 hosting)** and includes a built-in simulator,
so every behaviour can be demonstrated without hardware.

**Keywords:** overhead conductor breakage, low-voltage distribution, fault detection, fault localisation,
ESP32, IoT monitoring, voltage sensing, web dashboard, cloud telemetry.

---

## 2. Introduction and Background

Overhead low-voltage distribution lines run in open air for long distances and are exposed to weather, trees,
animals and traffic. A *broken conductor* (open-circuit fault) often does **not** draw a large short-circuit
current, so ordinary over-current protection (fuses, breakers) may never operate. If the broken end falls to the
ground it remains live and dangerous, yet the utility may see only a small change in load.

Detecting such a fault needs *distributed observation* of the line (voltage at several points), not only
protection at the source. Low-cost microcontrollers with Wi-Fi (ESP32), inexpensive voltage-sensing modules and
free cloud services now make a small distributed monitoring prototype affordable for a student project.

---

## 3. Problem Statement

> Design and demonstrate a low-cost system that monitors the voltage at several points of a low-voltage AC
> overhead line, detects a suspected conductor break or loss of supply, estimates the affected section of the
> line, supports a locally decided isolation of the faulty feeder, and presents the information clearly to an
> operator – without ever presenting missing or simulated data as a real measurement.

---

## 4. Objectives

1. Measure the RMS voltage at three monitoring points (Node A, Node B, Node C) along a low-voltage test line.
2. Detect **low voltage** and **loss of supply** at each node using configurable limits and time delays (to avoid
   false alarms from brief dips).
3. **Estimate the section** of the line between two nodes where an interruption is suspected.
4. Let the local controller decide on and perform isolation, and report **separately** *"shutdown commanded"* and
   *"switch feedback confirms open"*.
5. Detect **communication problems** (a node or controller that stops reporting) and show them as *Stale Data* /
   *Offline* – never as zero volts and never as a conductor break.
6. Store an **event history** (with CSV export) that survives restarts.
7. Provide a simple, plain-language **web dashboard** with a DEMO mode (simulation) and a LIVE mode (real device).
8. Host the system within **free-plan limits** so the demonstration costs nothing.

---

## 5. Scope and Limitations

**In scope**
- Single-phase, radial (tree-shaped) low-voltage test feeder on an isolated, current-limited supply.
- Three sensing nodes and one isolation switch controlled by the ESP32.
- Voltage-based detection and section estimation; event log; web dashboard; simulator.

**Not in scope / limitations (stated openly)**
- This is an **academic prototype**, not certified protection equipment and not for real utility installation.
- Voltage readings alone **cannot prove** that a wire is physically broken (a blown fuse, open switch or loose
  joint look the same). The system therefore reports *suspected* faults and *estimated* sections only.
- The exact point inside a section cannot be found; only the section between two nodes is estimated.
- **No automatic reclosing** and **no remote switching** from the website. After a trip the switch stays open until
  the **local** reset button on the controller is used.
- If a node loses power together with the line it measures, it goes silent; the software can then show *Offline*
  but not *No supply* for that node. The node electronics must therefore be powered independently of the
  monitored line (a hardware design decision – see Section 7).
- All electrical thresholds in the software are **configurable placeholders** until calibrated on the real
  circuit. No accuracy, response-time or safety figures are claimed.

---

## 6. Literature Survey

**[FILL: 5–10 references, each with 2–3 lines on what it did and how your project differs.]**
Suggested topics to search (check each source yourself before citing – none are cited here):

| Topic to search | What to note |
|---|---|
| Broken / downed conductor detection in LV and MV overhead lines | Methods used (voltage, current, impedance, harmonics) and their limits |
| Voltage-sensor-based or IoT fault detection on distribution lines | Sensors, communication, cost |
| GSM / Wi-Fi / LoRa based overhead line monitoring | Why Wi-Fi/HTTPS was chosen here |
| Fault localisation using several measurement nodes | How nodes are compared to find the section |
| Cloud dashboards for smart-grid / IoT monitoring | Free tiers, update methods |
| Safety standards on overhead line protection (IS / IEC / IEEE – as advised by your guide) | Why this is a prototype |

---

## 7. Proposed System

### 7.1 Block diagram

```
                      LOW-VOLTAGE TEST FEEDER (single phase)

  Supply ──[Isolation switch]──── Node A ──────── Node B ──────── Node C
              ▲   │                 │               │               │
              │   │ feedback        └───── voltage sensing ─────────┘
              │   ▼                                 │
         ┌────────────────────────────────────────────────┐
         │   ESP32 CONTROLLER (local protection, always    │
         │   decides on its own; works without internet)   │
         └───────────────────────┬────────────────────────┘
                                 │  Wi-Fi, HTTPS, JSON report every 5 s
                                 ▼
              CLOUD BACKEND  (Cloudflare Worker + D1 database)
        check report → judge nodes → estimate section → status → event log
                                 │
                                 ▼
              WEB DASHBOARD  (Vercel)  – status, line diagram,
              voltage dials, isolation status, event history

          DEMO mode: the same logic runs inside the browser with a
          simulated line – no hardware and no server data involved.
```

### 7.2 Hardware (to be completed by the hardware team)

| Item | Details |
|---|---|
| Controller | ESP32 development board – [FILL: exact board] |
| Voltage sensing at each node | [FILL: sensor/module, isolation method, calibration method] |
| Isolation switch | [FILL: relay/contactor type, rating, how it is driven] |
| Switch feedback | [FILL: auxiliary contact / voltage sense / not fitted] |
| Power for node electronics | [FILL: must be independent of the monitored line] |
| Test supply and protection | [FILL: isolated, current-limited supply; fuses; enclosure] |
| Reset button | Local button on the controller (no remote reset) |

> Safety note for the report: the prototype is demonstrated only on an isolated, current-limited low-voltage
> test setup, built and supervised as your guide requires. [FILL: safety arrangements]

### 7.3 Software (completed and tested without hardware)

| Layer | What it does |
|---|---|
| **Report checker** | Rejects malformed or impossible reports; spots duplicate and late messages; checks the device key |
| **Node judge** | Per node: is the reading usable? Normal, low, or absent – and has it lasted long enough (timers, hysteresis)? |
| **Locator** | Compares nodes along the line to estimate the affected section, or says "location uncertain" |
| **Feeder status** | Combines node results with the controller's switch report into one of five statuses |
| **Event log** | One event per problem, opened/closed automatically, saved in a database, CSV export |
| **Dashboard** | One page: status, isolation status, line diagram, fault location, node voltage dials, recent events, DEMO/LIVE switch |
| **Simulator** | A simulated line and controller; 18 scenarios incl. 5 one-click demo buttons |
| **ESP32 firmware skeleton** | Measurement, RMS, local protection logic and reporting; core logic tested on a PC (the board code is not yet compiled or tested on hardware) |

### 7.4 Technology used

| Area | Choice | Why |
|---|---|---|
| Backend logic | JavaScript (Node.js) – one shared code base | Same detection code runs on the laptop, in the cloud and in the browser demo |
| Cloud | Cloudflare Workers + D1 (free plan) | ₹0 hosting; HTTPS built in |
| Dashboard hosting | Vercel (free Hobby plan) | Simple static hosting |
| Frontend | Plain HTML / CSS / JavaScript, SVG dials | No heavy frameworks; easy to explain |
| Database | SQLite (laptop) / D1 (cloud) | Event history that survives restarts |
| Controller | ESP32, C++ (Arduino framework) | Wi-Fi, ADC, low cost |
| Testing | Automated tests (170) + 18 simulated scenarios | Behaviour proven without hardware |

---

## 8. Working Principle and Method

### 8.1 What the controller sends

Every 5 seconds (configurable) the ESP32 sends one JSON report containing, for each node: RMS voltage, whether the
reading is valid, the sensor status, and the controller's own supply judgement; plus the switch state (commanded
open? feedback open/closed/not fitted?). The report carries a device key; wrong keys are rejected.

### 8.2 How each node is judged

1. **Valid or not** – a reading that is missing, flagged faulty, or out of range is *invalid* and is **never
   converted to 0 V**.
2. **Normal / Low / Absent** – compared with configurable limits (as a fraction of nominal voltage), with
   hysteresis and a persistence time so a brief dip is not a fault.
3. **Freshness** – no valid reading for a configurable time → **Stale Data**, then **Offline**.

### 8.3 How the section is estimated

The nodes are in a line: Supply → A → B → C. If Node A has supply but Node B and Node C do not, the interruption is
estimated to be **between A and B**. If a node in the middle has no valid data, or the pattern is contradictory,
the answer is **"Location uncertain"**. If no node has supply, a source outage and a fault before Node A look the
same, so no section is named.

### 8.4 Display statuses

| Status | Meaning |
|---|---|
| NORMAL | All nodes have valid, normal readings |
| FAULT SUSPECTED | Low voltage or a suspected interruption has persisted long enough |
| ISOLATION PENDING | Shutdown was commanded but the feedback does not yet confirm it |
| ISOLATED | Shutdown commanded **and** feedback confirms the switch is open |
| DEGRADED / UNKNOWN | Data is missing or stale – the state cannot be judged (not a fault claim) |

Isolation is shown as two separate facts – **Command** (Not requested / Command issued) and **Feedback**
(Confirmed open / Not confirmed / Unavailable) – because a command alone does not prove the switch opened.

### 8.5 Safety design

- **Protection logic lives on the ESP32** and works with no internet and no website.
- The cloud and the website are **read-only observers**: no endpoint can operate a switch; no automatic reclose.
- Simulated readings are always labelled **DEMO / SIMULATED** and are kept completely separate from real data.
- Device keys are kept as secrets on the server and the controller, never in the public website or the repository.

---

## 9. Expected Outcomes

1. A working three-node prototype that reports voltages to the dashboard in near real time.
2. Correct identification of **low voltage**, **loss of supply** and **communication loss** in the simulator
   (already achieved) and on the hardware test line [FILL: after hardware testing].
3. Section estimation between nodes, with "uncertain" given honestly when evidence is insufficient.
4. A saved, exportable event history.
5. A free-to-host, explainable demonstration that does not need special equipment to show the software side.

---

## 10. Current Progress and Status

> Updated: [FILL: date]. Statements below match what has actually been tested.

| Item | Status |
|---|---|
| Detection logic, section estimate, event log, dashboard | **Done** – tested in simulation: 170 automated tests and 18 scenarios pass |
| Demo mode (browser simulator, 5 test buttons, voltage dials) | **Done** and tested |
| Cloud backend (Cloudflare Worker + D1) | **Deployed** (health check answers); device-key setup and live telemetry tests **pending** |
| Dashboard on Vercel | **Deployed** and shows LIVE/DEMO; real data test **pending** |
| ESP32 firmware | Core logic tested on a PC; ESP32 board code **written but not yet compiled or run on hardware** |
| HTTPS certificate in firmware | **Not yet added** |
| Sensors, switch, calibration, real thresholds | **Hardware team: pending** |
| Real-device end-to-end test | **Not yet performed** |

---

## 11. Applications

- Early warning of broken conductors on LV overhead distribution lines.
- A teaching and demonstration platform for IoT-based fault detection and smart-grid monitoring.
- A starting point for utility pilots (after proper engineering, standards compliance and certification).

---

## 12. Testing and Validation Plan

| Stage | What is checked | How |
|---|---|---|
| Software only | Every status and event for 18 simulated situations; missing data never shown as 0 V; offline timing | Automated tests, DEMO buttons |
| Interface | Report format, wrong key rejected, invalid data rejected, duplicate messages ignored | API check tool, test sender |
| Hardware (to do) | Sensor calibration against a multimeter; no-supply noise floor; real limits | Calibration helper tool + [FILL] |
| System (to do) | Create a real interruption on the test line; compare detected section with the true location; check isolation command vs feedback | [FILL: procedure approved by guide] |

No accuracy, response-time or safety values are claimed until the hardware tests are done.

---

## 13. Project Plan

**[FILL: dates for your college schedule.]** Suggested phases:

| Phase | Work | Status |
|---|---|---|
| 1 | Problem study, literature survey, architecture | Done |
| 2 | Simulator, detection logic, dashboard | Done |
| 3 | Event history, cloud backend, deployment | Mostly done (live tests pending) |
| 4 | Hardware build: sensors, switch, ESP32 firmware | [FILL] |
| 5 | Integration, calibration, testing on test line | [FILL] |
| 6 | Report, presentation, viva | [FILL] |

---

## 14. Estimated Cost

| Item | Cost (₹) |
|---|---|
| Cloud hosting (Cloudflare free plan, Vercel free plan) | 0 |
| Software tools | 0 |
| ESP32, sensors, relay/contactor, supply, enclosure, wiring | [FILL: by hardware team] |
| **Total** | [FILL] |

---

## 15. References

**[FILL: add the sources from your literature survey in your college's format.]**
Project documentation in the repository: `README.md`, `docs/ARCHITECTURE.md`, `docs/STATE_MACHINE.md`,
`docs/DATA_CONTRACT.md`, `docs/HARDWARE_ASSUMPTIONS.md`, `docs/HARDWARE_INTEGRATION.md`, `docs/DEPLOYMENT.md`.

---

## Appendix A – Likely viva questions (short answers)

| Question | Answer |
|---|---|
| Why not say "conductor broken"? | Voltage readings cannot prove a physical break; a blown fuse or open switch look the same. We say *suspected* and *possible*. |
| What if a node stops sending data? | It becomes *Stale Data* then *Offline*. It is never treated as 0 V and never as a break. |
| Who trips the switch? | Only the ESP32, locally. The website cannot operate a switch and there is no automatic reclose. |
| What if the internet or website is down? | Local protection on the ESP32 is unaffected; only the dashboard stops updating. |
| How does it find the section? | It compares neighbouring nodes: supply present before a section and absent after it → interruption between them. |
| Command vs feedback? | Command = controller asked for shutdown. Feedback = switch contact confirms it opened. Only both together show ISOLATED. |
| Are the limits final? | No – they are configurable placeholders until calibrated on the real circuit. |
| What does hosting cost? | ₹0 on free plans; daily free limits exist, and if exceeded the dashboard pauses until the next day while the ESP32 keeps protecting locally. |
| Is it tested on hardware? | [FILL: answer honestly at the time of the viva.] |

## Appendix B – Dashboard screenshots to include

1. Header with the DEMO / LIVE switch.
2. NORMAL state with three voltage dials.
3. *Suspected Line Interruption* demo: ISOLATED status, line diagram with the ✕ between Node A and Node B.
4. *Node Communication Failure* demo: a node showing *Stale Data* then *Offline* with no needle.
5. Recent events list.

(Open the site, choose DEMO, press the test buttons, and take the screenshots.)
