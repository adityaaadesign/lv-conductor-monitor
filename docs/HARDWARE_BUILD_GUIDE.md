# Hardware Build Guide – for the Hardware Team

**Project:** Detection of Breakage in Low-Voltage AC Distributed Overhead Conductors (BE ENTC)
**Who this is for:** the team members building the physical model (line, sensors, ESP32 controller, switch).
**Goal:** build a model that works *exactly* with the software that is already finished (dashboard, cloud
backend, detection logic), so that on demo day every part talks to every other part.

> **How to use this guide**
> - Read **Part 1 (Safety)** and **Part 2 (The big picture)** completely before buying anything.
> - Then work through the parts **in order**. Every part ends with a **"✅ Check before moving on"** list.
>   Do not skip these checks – a problem found early takes 5 minutes to fix, the same problem found on
>   demo day can take a whole day.
> - If something is unclear, you can paste the relevant section into ChatGPT and ask it to explain.
>   Read **Part 16** first for how to ask so that the answer still fits our software.
> - Values written as *"estimate"* are design calculations, not measurements. You will measure the real
>   values in Part 10 and write them in the hand-over sheet (Part 14).

---

## Contents

1. Safety rules (read first)
2. The big picture – what we are building and why
3. Shopping list (Bill of Materials)
4. Tools you need
5. Building the base board, poles and overhead line
6. The power side: 12 V AC supply, fuse, switch, loads
7. Node sensor boards (×3)
8. The controller board (ESP32, relay, feedback, reset button)
9. Programming the ESP32 (test sketches, then the real firmware)
10. Calibration – turning ADC numbers into volts
11. Connecting to the software (laptop first, then online)
12. Functional tests (the six demo situations)
13. Troubleshooting
14. Hand-over sheet (fill in and give to the software person)
15. Suggested timeline and work split
16. Using ChatGPT safely with this guide
17. Things you must NOT change without telling the software person
18. Explaining the model in the viva

---

## Part 1 – Safety rules (read first)

The project title says "low-voltage AC distribution". In the power industry, "low voltage" means the
normal 230 V / 415 V mains supply. **That voltage can kill.** For a student model built without
continuous expert supervision, we therefore build a **scaled-down model that runs at about 12 V AC**.
The detection idea is exactly the same at 12 V and at 230 V – only the numbers in the configuration change.

**Rules – no exceptions:**

1. **Nobody on the team touches 230 V wiring.** The only part connected to the wall socket is a
   **ready-made, closed 230 V → 12 V AC adapter**, or a 230 V → 12 V transformer that has been
   **mounted in a closed box and wired by the lab staff / guide**. If you use a bare transformer, the
   mains side (plug, fuse, switch, primary wires) is done and checked by the lab staff – not by the team.
2. The transformer **must be an isolating (double-wound) transformer**: separate primary and secondary
   windings. **Never** use an auto-transformer (variac), a capacitor-dropper circuit, or any
   "transformerless" supply. These are not isolated from mains and would make the whole model dangerous.
3. **Never use a DC adapter** for the line (for example a 12 V DC charger). Our firmware measures *AC*.
   With DC the software would show "No supply". (The ESP32 itself is powered separately from USB.)
4. **Always unplug the 12 V supply before changing any wiring** on the model.
5. Put a **fuse (2 A, slow-blow)** right after the 12 V output. Never replace it with a wire.
6. **Do not let the live wire touch the return wire** (that is a short circuit; the fuse will blow).
7. The 12 V lamps get **hot**. Use proper lamp holders and do not touch the bulbs when on.
8. Keep drinks away from the model. Work on a wooden or plastic table, not on metal.
9. Show the finished wiring to your guide **before the first power-on**.
10. **If your guide insists on a 230 V model:** that must be built in the lab, under staff supervision,
    with enclosed and certified modules, an RCD/ELCB-protected socket and proper fusing. This guide does
    not give 230 V wiring instructions on purpose. The software still works – only the configuration
    values change.

---

## Part 2 – The big picture

### 2.1 What the model shows

A small "distribution line" on a board: a supply, a switch, and **three poles (Node A, Node B, Node C)**
connected by overhead wires. Each pole has a **lamp** (the "consumer") and a **voltage sensor**.
One **ESP32 controller** reads all three sensors, decides **locally** whether to open the switch, and sends
the readings to the software over Wi-Fi.

You will be able to demonstrate on the model:

| You do this on the model | The dashboard shows |
|---|---|
| Everything connected | **NORMAL**, three dials showing ~12 V |
| Put the extra resistor in the last span | **FAULT SUSPECTED – low voltage at Node C** |
| Pull out the "break" link between A and B | **Possible interruption between Node A and Node B**, the ESP32 opens the switch, **ISOLATED** |
| Same, with the feedback link removed | **ISOLATION PENDING** – command issued, feedback **not confirmed** |
| Unplug Node C's sensor cable | Node C **No Data** – not 0 V, not a fault |
| Switch off the supply | All nodes **No supply**, no section named, **no trip** (a supply failure is not a line break) |

### 2.2 Block diagram

```
  230 V wall socket
        │  (closed adapter / boxed transformer – lab staff)
        ▼
  12 V AC ──[2 A fuse]──[SOURCE switch]──[RELAY SW-1 contact]──┬── span S-0A ──┬── span S-AB ──┬── span S-BC ──┐
                                                               │   (break     │   (break      │   (break      │
                                           POLE 0 (source)     │    link)     │    link)      │    link +     │
                                                               │            POLE A          POLE B   low-V resistor)  POLE C
                                                               │            lamp A          lamp B          lamp C
                                                               │            sensor A        sensor B        sensor C
  12 V AC return ──────────────────────────────────────────────┴──────────────┴───────────────┴───────────────┘
                                                                     (return wire runs along all poles)

            sensor cables (3 wires each)  ───────────────►  ESP32 CONTROLLER BOARD
            relay coil  ◄────── GPIO26                       (powered from USB 5 V, NOT from the line)
            feedback contact ──► GPIO27                                    │
            reset button ──────► GPIO25                                    │ Wi-Fi (2.4 GHz)
                                                                           ▼
                                                     Laptop (npm start)  or  Cloudflare cloud backend
                                                                           ▼
                                                                  Dashboard (browser / Vercel)
```

### 2.3 Names the software already uses (keep them exactly)

| Thing on the model | Name in the software |
|---|---|
| The ESP32 controller | `CTRL-01` |
| The relay that switches the line off | `SW-1` |
| Pole A / B / C sensors | `N-A`, `N-B`, `N-C` (in this order) |
| Span supply → A | `S-0A` |
| Span A → B | `S-AB` |
| Span B → C | `S-BC` |
| Mains frequency | 50 Hz (India) |

### 2.4 Five design decisions (and why)

1. **12 V AC line** – safe to touch, still real AC, so the same RMS measurement works.
2. **One central ESP32** for all three nodes – the software is configured for exactly this
   (one controller `CTRL-01` with nodes N-A, N-B, N-C). Simpler than three ESP32s.
3. **Sensors are passive resistor circuits powered from the ESP32, not from the line.**
   This matters: if a sensor were powered by the line it measures, a broken line would make the sensor
   go silent, and the software could only say "Offline" instead of "No supply" – locating the break
   would then be impossible.
4. **"Fail-safe" relay wiring:** the line is ON only while the relay coil is energised by a running
   ESP32. If the ESP32 crashes, loses power or is being reprogrammed, the line switches **off**.
5. **A real feedback contact:** we use a relay with **two sets of contacts that move together (DPDT)**.
   Set 1 switches the line, set 2 tells the ESP32 whether the relay really moved. This is what lets the
   dashboard show "**Confirmed open**" instead of just "command issued".

---

## Part 3 – Shopping list (Bill of Materials)

Buy from a local electronics market or online (Robu, Amazon, etc.). Check each item's **datasheet /
specification** against the "Required spec" column – that column matters more than the exact model.
Fill in the price column yourselves.

### 3.1 Power side

| # | Item | Required spec | Qty | Price (₹) |
|---|---|---|---|---|
| P1 | **12 V AC adapter** (AC output!) *or* 230 V → 12 V transformer in a closed box | Output **12 V AC**, at least **2 A** (24 VA). Isolating. If transformer: 0-12 V or 12-0-12 V, use only 0 and 12 | 1 | |
| P2 | Inline fuse holder + fuses | Glass fuse **2 A slow-blow (T2A)**, buy 5 spare fuses | 1 + 5 | |
| P3 | Toggle switch ("SOURCE") | ≥ 3 A, any voltage ≥ 30 V | 1 | |
| P4 | Lamp holders + **12 V incandescent bulbs** | 12 V, **5 W** each (e.g. vehicle parking/indicator bulbs). Incandescent, not LED (LED bulbs may not work on AC) | 3 (+2 spare bulbs) | |
| P5 | Wire-wound resistor or rheostat ("LOW-V") | **10 Ω, 5 W or more** (a 10 Ω rheostat is better – it lets you adjust) | 1 | |
| P6 | Toggle switch to bypass the LOW-V resistor | ≥ 3 A | 1 | |
| P7 | Bare tinned copper wire for the "overhead" spans | about 1 mm diameter (18–20 SWG), ~3 m | 1 roll | |
| P8 | Insulated hook-up wire | 0.5–0.75 mm², **red** (live) and **black** (return), ~5 m each | 2 | |
| P9 | Screw terminal blocks / 2-pin terminal strips | for the break links and joints | ~10 | |
| P10 | Banana plugs + sockets **or** short jumper wires with ring lugs | for the 3 removable "break links" (S-0A, S-AB, S-BC) | 3 sets | |

### 3.2 Controller and sensors

| # | Item | Required spec | Qty | Price (₹) |
|---|---|---|---|---|
| C1 | **ESP32 DevKit V1** (ESP32-WROOM-32, "classic" ESP32) | Must be the **classic ESP32** (not ESP32-S2/S3/C3 – their pin numbers differ). 30-pin or 38-pin both OK | 1 (+1 spare recommended) | |
| C2 | USB cable (data cable, not charge-only) | matches the board's USB socket | 1 | |
| C3 | 5 V USB power adapter (phone charger) | **5 V, 2 A**, good quality | 1 | |
| C4 | **DPDT relay, 5 V coil** | Coil **5 V**, contacts **DPDT**, contact rating **≥ 2 A at ≥ 30 V AC** | 1 (+1 spare) | |
| C5 | NPN transistor | **2N2222** or **BC337** (not BC547 – too weak for some relay coils) | 2 | |
| C6 | Diode | **1N4007** (flyback protection across relay coil) | 2 | |
| C7 | Diodes for input protection | **1N4148** | 10 | |
| C8 | Resistors, ¼ W, 1 % metal film | **100 kΩ** ×6, **10 kΩ** ×10, **1 kΩ** ×10 | | |
| C9 | Capacitors | **47 nF ceramic** ×5, **100 nF ceramic** ×10, **470 µF 16 V electrolytic** ×2 | | |
| C10 | Push button (momentary, normally open) | panel-mount, for "RESET" | 1 | |
| C11 | Perfboard / general-purpose PCB | ~10 × 15 cm for controller, 3 small pieces for sensors | 4 | |
| C12 | Female header strips | to plug the ESP32 in (so you can remove/replace it) | 2 | |
| C13 | **3-pin connectors** (JST-XH or similar, plug + socket) | one per sensor cable, plus spares | 5 sets | |
| C14 | 3-core cable (or 3 separate thin wires) | for sensor cables, ~1 m each | 3 m | |
| C15 | 2-pin connector or jumper ("FB-LINK") | to disconnect feedback for test 4 | 1 | |
| C16 | Plastic project box | to hold the controller board | 1 | |
| C17 | Labels / masking tape + marker | label every wire and terminal | – | |

### 3.3 Mechanical

| # | Item | Qty |
|---|---|---|
| M1 | Plywood or MDF board, about **90 cm × 30 cm**, 12 mm thick | 1 |
| M2 | Wooden dowels / PVC pipes for poles, ~25 cm tall | 4 |
| M3 | Small wooden strips for cross-arms, ~8 cm | 4 |
| M4 | Screws, small brackets, hot glue, cable ties | – |
| M5 | Plastic beads / nylon spacers (to look like insulators – optional) | 8 |

---

## Part 4 – Tools you need

- **Digital multimeter** with **AC voltage** range (essential – used for every check and for calibration).
- Soldering iron (25–40 W), solder, desoldering wick.
- Wire stripper, cutter, small screwdrivers, pliers.
- Hot-glue gun, drill (for the board and poles).
- Laptop with **Arduino IDE 2.x** and the project software (`npm start`), and a USB cable.
- A phone hotspot or Wi-Fi router that offers **2.4 GHz** (ESP32 cannot use 5 GHz Wi-Fi).

---

## Part 5 – Base board, poles and overhead line

### 5.1 Layout (top view, not to scale)

```
 ┌──────────────────────────────────────────────────────────────────────────────────────────────┐
 │  [12V AC IN]→[FUSE]→[SOURCE sw]                                                              │
 │        │                                                                                     │
 │   ┌────┴─────┐      ┌─────────┐               ┌─────────┐               ┌─────────┐           │
 │   │ POLE 0   │══════│ POLE A  │═══════════════│ POLE B  │═══════════════│ POLE C  │           │
 │   │ (source) │ S-0A │ lamp A  │     S-AB      │ lamp B  │  S-BC         │ lamp C  │           │
 │   └──────────┘  ⊗   │ sens A  │      ⊗        │ sens B  │  ⊗  [LOW-V]   │ sens C  │           │
 │                     └────┬────┘               └────┬────┘  [bypass sw]  └────┬────┘           │
 │  ⊗ = removable break link     sensor cables (3 wires each) run along the board edge          │
 │                          └────────────────────────┴───────────────────────┘                  │
 │   ┌──────────────────────────────────────┐                                                   │
 │   │ CONTROLLER BOX: ESP32, relay SW-1,   │   [RESET button]   [FB-LINK]                      │
 │   │ relay driver, sensor connectors A/B/C│                                                   │
 │   └──────────────────────────────────────┘                                                   │
 └──────────────────────────────────────────────────────────────────────────────────────────────┘
```

Suggested spacing: poles about **25 cm apart**. Keep the controller box at the front-left, near Pole 0,
so the relay sits close to the source.

### 5.2 Steps

1. Mark four pole positions on the board. Drill and fix the poles (screw from below + glue).
2. Fix a cross-arm at the top of each pole. On each cross-arm put **two terminals**:
   **left = LIVE (red label)**, **right = RETURN (black label)**.
3. String the **bare copper wire** between the poles for both the live and return conductors
   ("overhead" look). Keep at least **2 cm** between live and return so they can never touch.
4. In the **middle of each span**, cut the **live** wire and fit the **removable break link**
   (two terminals with a banana-plug link or a short jumper). Label them **BREAK S-0A**, **BREAK S-AB**,
   **BREAK S-BC**. The return wire is **never** broken.
5. In span **S-BC**, also put the **LOW-V resistor** in series with the live wire, with the **bypass
   toggle switch** connected across it (switch closed = resistor bypassed = normal).
6. Mount a **lamp holder at Poles A, B and C**, wired between that pole's LIVE and RETURN terminals.

> **Why every pole needs a lamp:** when a span is broken, the wire after the break must be pulled to 0 V.
> The lamp does that. Without a load, a broken wire can still pick up a few volts and confuse the reading.

### ✅ Check before moving on
- [ ] Live and return wires cannot touch anywhere, even if the board is moved.
- [ ] Every break link can be removed and re-inserted easily.
- [ ] Every terminal is labelled.

---

## Part 6 – The power side (12 V AC)

### 6.1 Wiring

```
 12V AC adapter ─── RED ──[FUSE T2A]──[SOURCE switch]──► to RELAY SW-1 contact COM1 (Part 8)
                                                         RELAY NO1 ──► Pole 0 LIVE ──► spans ──► poles A, B, C
 12V AC adapter ─── BLACK ──────────────────────────────► Pole 0 RETURN ──► return wire along all poles
                                                          │
                                                          └──► "GND-REF" wire to the controller GND (Part 8)
```

- The relay is wired in Part 8. **Until then**, connect the SOURCE switch output **directly** to Pole 0
  LIVE with a temporary wire so you can test the line alone.
- The **GND-REF** wire (thin black) connects the line's RETURN at Pole 0 to the ESP32 GND. This is the
  common reference for all voltage measurements. Connect it **only once**, at Pole 0.

> This GND-REF connection is safe **only because** the 12 V is isolated from mains by the transformer.
> **Never** do this with a 230 V line.

### 6.2 First power-on of the line (no electronics yet)

1. Check with the multimeter (power OFF, resistance/continuity mode): **no continuity** between LIVE
   and RETURN with the lamps removed (this checks for short circuits).
2. Put the lamps in. Bypass switch **closed** (normal). All break links **in**.
3. Plug in the adapter, turn SOURCE on. All three lamps should glow.
4. Measure **AC volts** between LIVE and RETURN at each pole. Write the values down.

**Expected (estimate):** about **11–14 V AC** at each pole (an adapter gives a bit more than 12 V when
lightly loaded). Poles A, B, C should be within a few tenths of a volt of each other.

5. Remove **BREAK S-AB** → lamps B and C go off, A stays on. Measure Pole B and Pole C: should be
   **close to 0 V**. Put the link back.
6. Open the **bypass switch** → lamp C gets dimmer. Measure Pole C: it should drop by roughly
   **15–25 %** (estimate). Adjust the rheostat if you have one. Close the bypass again.

### ✅ Check before moving on
- [ ] Voltages at A, B, C recorded (normal case): A = ___ V, B = ___ V, C = ___ V
- [ ] With S-AB removed, B and C read below 0.5 V.
- [ ] With the bypass open, C reads ___ V (lower than normal).
- [ ] Fuse not blown, nothing warm except the lamps.

---

## Part 7 – Node sensor boards (×3)

Each pole gets a small sensor board. It turns the ±17 V (peak) AC at the pole into a small signal of
about 1.6 V ± 0.8 V that the ESP32's ADC can read. It is **only resistors** – no chips – and it is
powered from the ESP32's 3.3 V through the cable.

### 7.1 Circuit (one per node – build three identical boards)

```
   Pole LIVE terminal ──[R1 100 kΩ]──┬──────────────► pin 2 "OUT"  (yellow)
                                      │
                                      ├──[R2 10 kΩ]──► pin 1 "3V3"  (red)
                                      │
                                      └──[R3 10 kΩ]──► pin 3 "GND"  (black)

   3-pin connector on the cable:  1 = 3V3,  2 = OUT,  3 = GND
```

How it works (simple version): R2 and R3 hold the output at the middle of the ESP32's range (~1.65 V).
R1 is a large resistor that adds a small "copy" of the AC waveform on top of that middle voltage.
The firmware removes the middle (DC) part and measures only the AC part.

**Use 1 % metal-film resistors.** Solder on a small piece of perfboard. Fix the board to the pole base.
Put heat-shrink or tape over R1's leg that connects to the live wire.

### 7.2 Protection and filter on the ESP32 side (one per node, on the controller board)

```
   Cable pin 2 "OUT" ──[1 kΩ]──┬──────────────► ESP32 ADC pin (GPIO34 / 35 / 32)
                               │
                               ├──[47 nF]──► GND          (removes noise)
                               ├──[100 kΩ]─► GND          (pull-down – see note)
                               ├──|>|──► 3V3   1N4148: anode at the signal, cathode to 3V3
                               └──|<|──► GND   1N4148: anode at GND, cathode at the signal
```

> **Why the 100 kΩ pull-down:** if a sensor cable is unplugged, the ESP32 input is pulled to 0 V. The
> firmware sees "no middle voltage" and reports the node as **No Data (NO_SIGNAL_REFERENCE)** – exactly
> what the dashboard should show for a disconnected sensor. Without this resistor, an unplugged cable
> would show random numbers.

### 7.3 Design numbers (estimates – you will measure the real ones)

| Quantity | Estimate |
|---|---|
| Middle (DC) voltage at the ADC pin | about 1.55–1.65 V (ADC reads about 1800–2100 counts) |
| Signal gain | about 0.045 (1 V at the pole → 45 mV at the ADC) |
| ADC signal at 12 V RMS | about ±0.77 V peak around the middle |
| Largest voltage before the ADC clips ("full scale") | about 20–22 V RMS at the pole |
| RMS reading at 12 V RMS | roughly 700–800 ADC counts |

### 7.4 Bench test of each sensor board (before mounting)

1. Connect pin 1 to 3.3 V and pin 3 to GND of a powered ESP32 (or any 3.3 V supply). Leave R1 unconnected.
2. Measure **DC volts** between OUT and GND: should be about **1.65 V**.
3. Now connect R1 to a pole's LIVE (12 V AC on). Measure **AC volts** between OUT and GND:
   about **0.5–0.6 V AC** (estimate). DC volts should still be about 1.65 V.

### ✅ Check before moving on
- [ ] All three boards give ~1.65 V DC at OUT with no line connected.
- [ ] All three give a similar small AC voltage at OUT when connected to the line.
- [ ] Each board and cable is labelled A, B, C.

---

## Part 8 – The controller board

### 8.1 ESP32 pin plan (do not change without updating `config.h`)

| ESP32 pin | Connected to | Direction | Notes |
|---|---|---|---|
| **GPIO34** | Sensor **N-A** OUT (via 1 kΩ + protection) | input (ADC1) | |
| **GPIO35** | Sensor **N-B** OUT | input (ADC1) | |
| **GPIO32** | Sensor **N-C** OUT | input (ADC1) | |
| **GPIO26** | Relay driver (transistor base via 1 kΩ) | output | **HIGH = coil ON = line ON** |
| **GPIO27** | Feedback contact (via FB-LINK) | input, pull-up | **LOW = switch OPEN** |
| **GPIO25** | RESET button to GND | input, pull-up | LOW while pressed |
| **3V3** | Sensor cables pin 1 | power | for the sensor boards only |
| **GND** | Sensor cables pin 3, GND-REF to line return, transistor emitter, feedback COM2, button | ground | |
| **VIN / 5V** | Relay coil + (from USB 5 V) | power | |

> **Why these pins:** only **ADC1** pins (GPIO32–39) can be read while Wi-Fi is on. GPIO34/35 are
> input-only (fine for sensors). GPIO25/26/27 are safe general pins. **Avoid** GPIO0, 2, 5, 12, 15
> (they affect booting) and GPIO6–11 (used by the flash memory).

### 8.2 Relay driver (the ESP32 cannot drive a relay coil directly)

```
                      +5V (VIN)
                         │
             ┌───────────┼───────────┐
             │           │           │
       1N4007 (cathode   │   470 µF (+ to 5V)
        to +5V)        RELAY COIL      │
             │           │           GND
             └───────────┤
                         │
                      collector
 GPIO26 ──[1 kΩ]──┬── base     2N2222 / BC337
                  │   emitter
              [10 kΩ]    │
                  │      │
                 GND    GND
```

- The **1N4007 diode** across the coil protects the transistor from the voltage spike when the coil
  switches off. Its **stripe (cathode) goes to +5 V**. If you forget it, the transistor will die.
- The **10 kΩ** from base to GND keeps the relay **off** while the ESP32 is starting up.
- The **470 µF** capacitor on 5 V stops the ESP32 from resetting when the relay clicks.

### 8.3 Relay contacts – line switching and feedback

A DPDT relay has **two sets of contacts** that always move together:
Set 1 = COM1, NC1, NO1. Set 2 = COM2, NC2, NO2. (Check the pin diagram printed on the relay or its
datasheet – pin positions differ between relay models.)

```
 SET 1 – switches the line:
     from SOURCE switch ──► COM1
     NO1 ──────────────────► Pole 0 LIVE
     NC1 ── (not used, leave unconnected)

 SET 2 – feedback to the ESP32:
     COM2 ──► GND
     NC2  ──► FB-LINK ──[1 kΩ]──┬──► GPIO27
                                └──[100 nF]──► GND
     NO2  ── (not used)
```

What happens:

| Situation | Coil | Line | Set 2 (NC2–COM2) | GPIO27 | Firmware reads |
|---|---|---|---|---|---|
| ESP32 running, normal | ON | **ON** | open | HIGH (pull-up) | CLOSED (switch closed) |
| ESP32 has tripped | OFF | **OFF** | closed | LOW | **OPEN** (confirmed) |
| ESP32 off / starting / crashed | OFF | **OFF** | closed | – | – (fail-safe) |
| Tripped, but FB-LINK removed (test 4) | OFF | OFF | – | HIGH | CLOSED → "Not confirmed" |

### 8.4 Reset button

One leg to **GPIO25**, the other to **GND**. Mount it on the controller box and label it **RESET**.
After a trip, the line stays off until someone presses this button (there is **no automatic
reclosing**, and the website cannot reset anything).

### 8.5 Building the board

1. Solder **female headers** for the ESP32 (do not solder the ESP32 itself – it must be replaceable).
2. Build the relay driver (8.2) and the relay (8.3).
3. Build three input circuits (7.2) and the three 3-pin sensor sockets, labelled **A**, **B**, **C**.
4. Add terminals for: GND-REF, SOURCE in → COM1, NO1 → Pole 0, FB-LINK, RESET button.
5. **Before plugging in the ESP32:** with the multimeter (power off), check there is **no short** between
   5V and GND, and between 3V3 and GND.
6. Put the board in the project box. Keep the 12 V AC wires (relay set 1) **away** from the low-voltage
   signal wires (at least 1 cm), and tie them down.

### 8.6 Wire colours (use them everywhere)

| Colour | Use |
|---|---|
| Red (thick) | 12 V AC live |
| Black (thick) | 12 V AC return |
| Red (thin) | 3.3 V to sensors |
| Black (thin) | GND (sensors, GND-REF) |
| Yellow | Sensor signal (OUT) |
| Green | Feedback |
| White | Reset button |
| Blue | Relay drive (GPIO26) |

### ✅ Check before moving on
- [ ] No short between 5V–GND and 3V3–GND.
- [ ] 1N4007 stripe facing +5 V.
- [ ] Relay contact pins checked against the relay's own pin diagram.
- [ ] Line wiring (set 1) physically separated from signal wiring.

---

## Part 9 – Programming the ESP32

### 9.1 Install the software (one time)

1. Install **Arduino IDE 2.x**.
2. *File → Preferences → Additional boards manager URLs*: add the Espressif ESP32 URL
   (search "Arduino ESP32 boards manager URL" – it is on Espressif's official GitHub page).
3. *Tools → Board → Boards Manager*: install **"esp32 by Espressif Systems"**.
4. Board: **ESP32 Dev Module**. Port: the COM port that appears when you plug in the ESP32.
   (If no port appears, install the USB driver for your board's USB chip – **CP210x** or **CH340**.)
5. Serial Monitor speed: **115200**.

### 9.2 Test sketch 1 – relay, feedback and button (line connected, sensors not needed)

Upload this small program. It switches the relay every 3 seconds and prints what the feedback and button show.

```cpp
// TEST 1: relay, feedback contact and reset button
const int RELAY = 26, FEEDBACK = 27, BUTTON = 25;

void setup() {
  Serial.begin(115200);
  pinMode(RELAY, OUTPUT);
  digitalWrite(RELAY, LOW);            // coil OFF = line OFF
  pinMode(FEEDBACK, INPUT_PULLUP);
  pinMode(BUTTON, INPUT_PULLUP);
}

void loop() {
  static bool coilOn = false;
  static unsigned long last = 0;
  if (millis() - last > 3000) {
    last = millis();
    coilOn = !coilOn;
    digitalWrite(RELAY, coilOn ? HIGH : LOW);
  }
  bool fbLow = digitalRead(FEEDBACK) == LOW;
  Serial.printf("coil %-3s (line should be %-3s) | feedback %s -> switch %s | button %s\n",
                coilOn ? "ON" : "OFF", coilOn ? "ON" : "OFF",
                fbLow ? "LOW " : "HIGH", fbLow ? "OPEN  " : "CLOSED",
                digitalRead(BUTTON) == LOW ? "PRESSED" : "released");
  delay(300);
}
```

**Expected:** the relay clicks every 3 s; lamps go on/off with it; when the coil is OFF the feedback
shows **LOW → OPEN**, when ON it shows **HIGH → CLOSED**; pressing RESET shows PRESSED. Remove FB-LINK:
feedback always shows HIGH/CLOSED.

### 9.3 Test sketch 2 – the three sensors

```cpp
// TEST 2: raw ADC check for the three node sensors (1 second at 2000 samples/s)
#include <math.h>
const int PINS[3] = {34, 35, 32};
const char* NAMES[3] = {"N-A", "N-B", "N-C"};
const int RELAY = 26;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  pinMode(RELAY, OUTPUT);
  digitalWrite(RELAY, HIGH);           // keep the line ON during this test
}

void loop() {
  const int N = 2000;
  double sum[3] = {0}, sumSq[3] = {0};
  int mn[3] = {4095, 4095, 4095}, mx[3] = {0, 0, 0};
  unsigned long next = micros();
  for (int k = 0; k < N; k++) {
    while ((long)(micros() - next) < 0) {}
    next += 500;                       // 500 µs = 2000 samples per second
    for (int i = 0; i < 3; i++) {
      int v = analogRead(PINS[i]);
      sum[i] += v; sumSq[i] += (double)v * v;
      if (v < mn[i]) mn[i] = v;
      if (v > mx[i]) mx[i] = v;
    }
  }
  for (int i = 0; i < 3; i++) {
    double mean = sum[i] / N;
    double var = sumSq[i] / N - mean * mean;
    if (var < 0) var = 0;
    Serial.printf("%s  mean=%4.0f  min=%4d  max=%4d  rmsCounts=%6.1f\n",
                  NAMES[i], mean, mn[i], mx[i], sqrt(var));
  }
  Serial.println("----");
  delay(500);
}
```

**Expected (estimates):**

| Situation | mean | min / max | rmsCounts |
|---|---|---|---|
| Line ON, normal | ~1800–2100 | well inside 0…4095 (not touching 0 or 4095) | roughly 700–800 |
| Break link removed before that node | ~1800–2100 | close to mean | small (noise only, < ~30) |
| Sensor cable unplugged | **near 0** | near 0 | ~0 |

If `min` reaches **0** or `max` reaches **4095**, the signal is clipping – see Troubleshooting.
**Write down the "rmsCounts" with the supply OFF** – that is the noise floor (needed in Part 10).

### 9.4 The real firmware

The firmware is in the project repository: `firmware/esp32-controller/`. Open
`esp32-controller.ino` in Arduino IDE (the `src/` folder is included automatically).

> **Status:** this firmware has been written and its core logic tested on a PC, but it has **never been
> compiled for an ESP32 or run on hardware**. Expect small compile errors the first time. Copy the
> **exact error text** into ChatGPT (see Part 16) – do not change the logic, only fix the compile error.

Edit **`config.h`** – set these values:

| Setting in `config.h` | Value for this model |
|---|---|
| `NODE_ADC_PINS` | `{34, 35, 32}` |
| `RELAY_PIN` | `26` |
| `RELAY_OPEN_LEVEL` | `LOW` (coil off = switch open = line off) |
| `FEEDBACK_PIN` | `27` |
| `FEEDBACK_OPEN_LEVEL` | `LOW` |
| `RESET_BUTTON_PIN` | `25` |
| `MAINS_HZ` | `50` |
| `SAMPLE_RATE_HZ` | `2000` (leave) |
| `REPORT_INTERVAL_MS` | `1000` for the laptop tests, `5000` for the online (Cloudflare) setup – ask the software person |
| Every `voltsPerCount` in `NODES` | `1.0` for the first calibration (Part 10) |
| `SUPPLY` → nominal volts | the **measured** normal voltage from Part 6 (e.g. 12.4) |
| `WIFI_SSID`, `WIFI_PASSWORD` | your 2.4 GHz hotspot – **never upload this to GitHub** |
| `SERVER_URL`, `DEVICE_KEY` | given by the software person |

Upload and open the Serial Monitor. You should see a start-up line and then lines starting with
`REPORT {...}` once per report interval.

**Error messages you may see and what they mean:**

| Serial Monitor shows | Meaning |
|---|---|
| `CONFIG ERROR: set NODE_ADC_PINS` | pins still -1 in config.h |
| `WARNING: RELAY_PIN not set – local protection is DISABLED` | relay pin still -1 |
| `WARNING: Wi-Fi/server/key still placeholders` | fine for first tests – reports only print to Serial |
| `SERVER REFUSED (HTTP 400): …` | the server explains which field is wrong – send this line to the software person |
| `SERVER REFUSED (HTTP 401)` | wrong device key |
| `SERVER BUSY (HTTP …)` | server busy / over limit – the report is kept and resent later |

### ✅ Check before moving on
- [ ] Test sketch 1 passed (relay, feedback, button).
- [ ] Test sketch 2 passed for all three nodes; noise floor written down.
- [ ] Real firmware compiles, uploads and prints `REPORT` lines.

---

## Part 10 – Calibration (ADC counts → volts)

The firmware calculates `volts = rmsCounts × voltsPerCount`. You find `voltsPerCount` for each node
with a multimeter.

### 10.1 Simple method (only needs the Serial Monitor)

1. In `config.h`, all three `voltsPerCount` = `1.0`. Upload. (Now the "voltage" in the REPORT lines is
   really in ADC counts – that is expected.)
2. Line ON, everything normal. Wait 30 seconds.
3. With the multimeter measure the **AC voltage at Pole A, B and C**. Write: `VA`, `VB`, `VC`.
4. From the `REPORT` lines, read `voltage_rms` for N-A, N-B, N-C over several reports and take the
   average. Write: `CA`, `CB`, `CC`.
5. Calculate: `voltsPerCount_A = VA / CA`, same for B and C. (Expected roughly **0.015–0.018**, estimate.)
6. Put the three values into `config.h`, upload again. Now `voltage_rms` should match the multimeter
   within a few percent.
7. **Check at a second voltage:** open the LOW-V bypass, compare Pole C with the multimeter again.
   Write down both values (this shows how accurate the sensor is away from normal voltage).

### 10.2 Method using the project software (optional)

The software person can run the calibration helper on the laptop (`npm run calibrate`), which does the
same calculation from stored readings. Steps are in `docs/INTEGRATION_DAY_CHECKLIST.md`.

### 10.3 Values the software needs from you

| Measure this | How | Why the software needs it |
|---|---|---|
| **Normal voltage** at the poles | multimeter, line ON, normal | becomes `nominal_voltage_v` (all limits are % of this) |
| **Noise floor** | supply OFF, `voltage_rms` after calibration | the "no supply" limit must be safely above this |
| **Low-voltage reading at C** | bypass open | to check the "low voltage" limit catches it |
| **Full-scale voltage** | from Part 7.3 estimate, or the voltage where the ADC starts to clip | becomes `sensor_full_scale_v` and the dial range |
| **Trip time** | stopwatch / phone video from pulling S-AB to the relay click | to confirm the protection delay |

Write all of these in the **hand-over sheet (Part 14)**. Do not guess – only measured values.

---

## Part 11 – Connecting to the software

**Do this together with the software person** (one short session is enough). Always test with the
**laptop first**, then online.

### 11.1 Laptop (local) test

1. Software person: starts the LIVE server on the laptop (`npm start`), sets the device key, and tells
   you the laptop's IP address. Laptop and ESP32 on the **same 2.4 GHz hotspot**.
2. In `config.h`: `SERVER_URL = "http://<laptop-ip>:8080/api/v1/telemetry"`, `DEVICE_KEY` = the key,
   `REPORT_INTERVAL_MS = 1000`. Upload.
3. Open the dashboard on the laptop (`http://localhost:8080`, switch at the top on **LIVE**).
   You should see three dials with real voltages and the status **NORMAL**.

### 11.2 Online (Cloudflare) test

The online backend needs HTTPS. The firmware already supports it, but a **root certificate** must be
added to `SERVER_ROOT_CA` in `config.h` – the software person will give you this (steps are in
`docs/DEPLOYMENT.md`, section "HTTPS on the ESP32"). Then set `SERVER_URL` to the Cloudflare address,
`REPORT_INTERVAL_MS = 5000`, upload, and watch the online dashboard
(https://lv-conductor-monitor.vercel.app, switch on **LIVE**).

---

## Part 12 – Functional tests (the six demo situations)

Do each test, note what the dashboard shows and how long it took, and tick it.
**The ESP32 must protect the line even if the laptop/Wi-Fi is off** – test 6 proves that.

| # | Do this on the model | Expected on the model | Expected on the dashboard | ✔ |
|---|---|---|---|---|
| 1 | Everything normal | 3 lamps on | **NORMAL**, three dials ~12 V, Command: Not requested | |
| 2 | Open the LOW-V bypass switch | lamp C dimmer, nothing trips | **FAULT SUSPECTED**, Node C **Low Voltage** (after a few seconds), no shutdown | |
| 3 | Remove **BREAK S-AB** | lamps B, C off → after ~1 s relay clicks → **all lamps off** | **ISOLATED**, "Possible interruption between Node A and Node B", Feedback **Confirmed open** | |
| 3b | Press **RESET** (with S-AB still removed) | line comes back, trips again after ~1 s | same as 3 | |
| 3c | Put S-AB back, press **RESET** | all lamps on, stays on | back to **NORMAL** (may take a few seconds) | |
| 4 | Remove **FB-LINK**, then repeat test 3 | same as 3 | **ISOLATION PENDING**, Command issued, Feedback **Not confirmed** – never ISOLATED | |
| 5 | Unplug **Node C's sensor cable** | lamps unchanged, **no trip** | Node C **No Data** and a "Sensor fault" warning – **not 0 V, not a line break** | |
| 6 | Switch off the laptop Wi-Fi / hotspot, then remove S-AB | relay **still trips after ~1 s** (protection does not need Wi-Fi) | while off: the controller shows as offline. After Wi-Fi returns: switch shown open (command issued, feedback confirmed). The section may show **"uncertain"**, because the server did not see the moment of the break live – the saved reports arrive late and are kept as history only. This is expected | |
| 7 | Turn the **SOURCE** switch off | all lamps off, **no trip** | all nodes **No Supply**, no section named | |

Also test: **break in span S-0A** → all nodes lose supply → this looks the same as a supply failure,
so the ESP32 does **not** trip and the dashboard does **not** name a section. This is correct and honest
behaviour (two situations that look identical must not be guessed). Mention it in the viva.

---

## Part 13 – Troubleshooting

| Problem | Likely cause | What to do |
|---|---|---|
| ESP32 not visible in Arduino IDE | charge-only cable / missing driver | use a data cable; install CP210x or CH340 driver |
| Upload fails "Failed to connect" | board not in download mode | hold the **BOOT** button while upload starts |
| ESP32 resets when relay clicks ("Brownout detector") | weak 5 V supply | use a good 5 V 2 A adapter; check the 470 µF capacitor |
| Relay never switches | transistor wired wrong / diode reversed / dead transistor | check base resistor, emitter to GND, diode stripe to +5 V |
| Relay clicks but lamps don't change | contact pins mixed up | check COM1/NO1 against the relay's pin diagram |
| Feedback always HIGH / CLOSED | FB-LINK removed, wrong contact (NO2 instead of NC2) | check set-2 wiring |
| A node always reads 0 counts, mean near 0 | wrong pin, cable unplugged, missing 3V3 to sensor | check pins 34/35/32 and the cable |
| Readings jump around a lot | loose GND-REF, long unscreened cables, missing 47 nF | tighten connections, twist sensor cable wires together |
| `min = 0` or `max = 4095` (clipping) → SATURATED | line voltage too high or R1 too small | check you use the 12 V tap (not 24 V); R1 must be 100 kΩ |
| Firmware says `NO_SIGNAL_REFERENCE` | mean outside 1000–3100 counts → bias missing | check R2/R3 and the 3V3 wire |
| Wi-Fi never connects | 5 GHz network / wrong password | use a 2.4 GHz hotspot |
| `SERVER REFUSED (HTTP 400)` | report format problem | send the full line to the software person |
| Broken span still shows a few volts | no lamp at that pole | every pole must have a lamp |
| Fuse blows | live touching return | power off, find and fix the short |

---

## Part 14 – Hand-over sheet (fill in and give to the software person)

| Item | Value | Measured how / note |
|---|---|---|
| Supply used (adapter/transformer, rating) | | |
| Normal voltage at A / B / C (V AC) | / / | multimeter, all lamps on |
| Voltage at C with LOW-V resistor (V) | | multimeter |
| Noise floor A / B / C with supply OFF (V) | / / | after calibration |
| `voltsPerCount` A / B / C | / / | Part 10 |
| ADC mean (counts) A / B / C | / / | test sketch 2 |
| Highest RMS before clipping (V), if measured | | |
| Relay model, coil voltage, contact rating | | |
| Relay wiring | NO1 for line, NC2 for feedback (as Part 8)? Yes / No | |
| Feedback fitted? | Yes / No | |
| Measured trip time (break → relay click) | | phone video |
| Firmware compiled? Version / changes made | | |
| ESP32 board model | | |
| Wi-Fi used (2.4 GHz?) | | |
| Photos of the model and boards | attached? | |
| Results of the 7 functional tests | attached? | Part 12 table |

The software person uses this to set `nominal_voltage_v`, `sensor_full_scale_v`, the dial range and the
detection limits in `config/feeder.json` and `config/detection.json`, and to change
`"placeholder": true` to `false` for every value you measured.

---

## Part 15 – Suggested timeline and work split

| Week | Work | Who (suggestion) |
|---|---|---|
| 1 | Read this guide, safety approval from guide, buy all parts | everyone |
| 1–2 | Base board, poles, spans, break links (Part 5) | member 1 |
| 2 | Power side, first power-on checks (Part 6) | member 1 (+ lab staff for the transformer box) |
| 2 | Three sensor boards + bench test (Part 7) | member 2 |
| 2–3 | Controller board (Part 8) | member 2 |
| 3 | Arduino IDE, test sketches 1 and 2 (Part 9.1–9.3) | member 3 |
| 3 | Real firmware compiles and runs (Part 9.4) | member 3 |
| 4 | Calibration, hand-over sheet (Parts 10, 14) | members 2 + 3 |
| 4 | Connect to software, functional tests (Parts 11, 12) – with the software person | everyone |
| 5 | Fix problems, rehearse the demo twice, take photos and videos | everyone |

---

## Part 16 – Using ChatGPT safely with this guide

ChatGPT is good at explaining circuits and fixing compile errors. It does **not** know our software, so:

1. **Paste the relevant part of this guide** first, then your question.
2. Tell it the constraints every time, for example:

   > "This is a 12 V AC student model (isolated transformer). The ESP32 is a classic ESP32 DevKit.
   > Sensors are on GPIO34, 35, 32 (ADC1), relay on GPIO26 (HIGH = line on), feedback on GPIO27
   > (LOW = switch open), reset button on GPIO25. Do not change pins, the trip rule, the report format or
   > the safety behaviour – only help me with: <your problem>."

3. For **compile errors**: paste the **exact error text** and the lines around it. Ask for the smallest
   change that fixes the error.
4. For **wiring questions**: describe exactly what is connected to what (pin to pin).
5. **Do not accept advice that:**
   - connects anything to 230 V, or removes the transformer/fuse;
   - uses a DC supply for the line;
   - turns off certificate checking (`setInsecure()`) or puts the device key in a public place;
   - changes node names, the report format or adds automatic reclosing;
   - uses ADC2 pins (GPIO0, 2, 4, 12–15, 25–27) for the sensors.
6. If ChatGPT's answer contradicts this guide, **ask the software person** before changing anything.

---

## Part 17 – Things you must NOT change without telling the software person

| Do not change | Because |
|---|---|
| Node names `N-A`, `N-B`, `N-C`, their order, `CTRL-01`, `SW-1` | the server refuses unknown names |
| The report format (`REPORT {...}` JSON) | the server validates every field |
| `REPORT_INTERVAL_MS` | the server's Stale/Offline timers depend on it |
| Adding or removing a node | the software topology must be changed to match |
| The trip rule / no automatic reclosing | it is part of the project's safety design |
| Using DC instead of AC | the measurement only works on AC |

---

## Part 18 – Explaining the model in the viva

- **"Why 12 V and not 230 V?"** – For safety. The detection method is the same at any voltage; only
  configuration values (nominal voltage, limits) change. A real installation would use isolated,
  certified 230 V sensors.
- **"How do you detect a break?"** – Each pole measures voltage. Supply present before a span and absent
  after it = a suspected interruption in that span. We say *suspected*, because a blown fuse or loose
  joint looks the same.
- **"Who switches off the line?"** – Only the ESP32, locally, within about a second, even without
  internet. The website only displays; it cannot switch anything.
- **"How do you know the switch really opened?"** – The relay's second contact set (feedback). Only when
  feedback confirms does the dashboard say ISOLATED.
- **"What if a sensor fails?"** – It is shown as No Data / Offline, never as 0 V and never as a break.
- **"What if the controller itself fails?"** – The relay drops out and the line turns off (fail-safe).

---

### Notes for the software / firmware person (not for the hardware team)

These came up while writing this guide and should be handled in the firmware/software before the demo:

1. **Lockout after a reboot:** the firmware keeps the "tripped" state only in RAM. If the ESP32 reboots
   after a trip, it would switch the line back on – an automatic reclose. Save the lockout in flash
   (Preferences/NVS) and restore it at start-up.
2. **Feedback timing online:** with 5 s reports, the server's `isolation_feedback_timeout_ms` (3 s) can
   expire before the report that shows feedback OPEN arrives. Either send an immediate report when the
   feedback changes, or raise the timeout above the report interval.
3. After the hand-over sheet: update `config/feeder.json` (`nominal_voltage_v`, `sensor_full_scale_v`,
   `gauge_min_v`, `gauge_max_v`), `config/detection.json`, and the firmware `SUPPLY` values, then redeploy
   the Cloudflare Worker.
