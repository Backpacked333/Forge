# FORGE World simulation guide

See [README.md](README.md) for local setup. Run npm commands from the project root. Source paths in this guide are relative to `src/`.

## Front door

Open #part, or choose a part on the front page. Without a file it shows the sample bearing mount.

- reach17.js lays the part on its broadest side and looks at it from the six sides of the file's axes. Surface that is hidden from above and below is checked from the other sides, then from 90 directions all around. Whatever is still hidden is colored red, and the part gets no price.
- check17.js then measures what a machinist looks for. An inside corner is sharp when a cutter can't stand on either of its two faces. A rounded one is judged by its depth against the widest cutter that fits. Gaps are measured in front of about 4,500 points, and the metal behind them.
- The limits are rules of thumb: a cutter may stick out 4 times its width before we ask and 8 times before we want a change, and a wall may be 10 times as tall as it is thick, or 0.8 mm thin. They don't change the price. The page says when something isn't priced.
- A hole the size of a tapping drill, M3 to M12, gets a question about threads. The file can't answer it.
- It doesn't check the tool holder, clamping force, surface finish or collisions, and it doesn't read tolerances from a file. Folds shorter than about 0.8% of the part are skipped as mesh noise. A corner rounded with triangles that don't line up along it isn't measured.
- The cutting time and the block come from route6.js and the price from cell14.js, so the CAD lab and the overnight cell agree with it. The rates are assumptions. The price is not a quote.
- A file with an open surface, more than one body, or a size outside the mill is refused with a reason.

## Repair demo

Open #repair. A broken arm and its spec sheet go in, and a new arm comes out, in eight steps.

- Made up: the arm, its owner, the damage, the scan and the readings on the new part. The scan is 9,000 points on the damaged shape with 0.012 mm of noise. The readings are drawn at random inside each limit, except the main bore, which always comes out small and is cut again.
- Worked out: the sheet is read as text. The scan is lined up with the arm the sheet describes, giving far-off points less say. Each size is then fitted to the points near it, so changing the damage changes the results.
- A size that is gone or worn comes from the paper. A round hole that is evenly bigger was changed on purpose, so the owner is asked. Sizes the sheet never gives are measured and rounded to the nearest millimeter. The blends between the arm and its ends are assumed.
- The rebuilt arm uses the front door's planner and price. The scan, the M6 thread and postage are not priced. The two-day timeline is a goal and not a measurement.
- It reads typed text only. It doesn't read photographs or drawings, and nobody can send in a part yet.

## Walkthrough

`#walk` is the guided way in. It has 29 steps in seven parts: the problem, plan it, make it, check it, build it, where to start and what it becomes. It borrows the scenes of the other modes and sets their clocks, so each picture is the running simulation and not a video. The factory clock shows order time through the first five parts and is hidden for the last two, which are not part of the order.

Each step has one idea, a few figures and the question it leaves open. The next step answers that question. **How it works** pauses the step and explains the method and the hard part. The link beside it opens the same moment with all its controls, and **Back to the walkthrough** returns to the step you left. The walkthrough borrows the simulators: a demand, a hall or a night you had set up is put aside while it runs and is back when you leave. A choice made on a step stays in the walkthrough. A link such as `#walk/scan` opens one step.

Twelve steps have a choice, such as waiting for a broken mill, dropping in a rush order or cutting the power to a site. A choice presses the same buttons the simulator has, and the step waits while someone tries things.

The figures describe the default order, with one outage on C4 and one bore 60 µm small. `node test-walk16.mjs` compares them with the scheduler, the measurements, the hall and the campus plan. The business figures come from the same file as the Vision and Phase 1 pages. Each of the three sites can make 500 a month, so any two can carry the order. The network of up to 100 halls is imagined. `near16.js` holds where the halls would go and what share of people in cities would live within 400 km of one in a straight line, which the page calls a day's drive.

## Vision

The page opens on the argument for FORGE: why parts are slow, what a complete loop looks like, what follows, and who is needed to build it. It is written for potential cofounders first and investors second. The words and the arithmetic are in `vision15.js`. Nothing on it claims work already done. The photos are concept images and the page says so.

Every number comes from a linked source, from the app's own simulators, or from an assumption that the page states. Sliders change the assumptions.

- **The problem** follows one order of 20 brackets through an ordinary shop. Hand a step to FORGE and the order still waits at the next one. Hand over all six and 15 working days become 31 hours, because the mill runs day and night and nothing waits between steps. The work hours and queues are assumptions for a small shop.
- **The loop** has seven steps. Each starts with what the last one handed on, and the page shows both. The wear chart on the Correct step is one mill on one simulated night, with correction on or off. Each part is measured before it leaves the jaws, because a part can't go back in exactly the same place.
- **The memory curve** assumes that a fixed share of expert time is saved each time experience doubles. This is the claim to prove first.

## Phase 1

#phase1 compares three ways to start: #phase1/software, #phase1/cell and #phase1/factory, with #phase1/compare beside them. The switch at the top changes from first customers to ultimate customers, and the demo changes with it.

- **Software** plans four requests. The shapes, routes and minutes are what the reader under Your part finds in the four example files. The order of the cuts, the questions, the queue and four hours of work by hand for each new part are illustrative. For ultimate customers the same part goes to four plants, and one machine hasn't shown it can hold the limit.
- **Cells** runs a night with the simulator behind #cell. A probe measures each seat before the jaws open, so one that is too small can be opened a little more. The live cell at #cell doesn't have the probe and measures at the gauge only. Drag through the night, or break a mill at 01:00 and the other two take over its work. Stop the robot instead and the night ends early, because all three mills share it. The page says so, as the first fault to design out.
- **Factory** schedules a week of invented orders in the browser, soonest promise first. The first part of each new design is cut in the day with a person watching, and only then can the cells run it at night. An urgent order fits in the first customers' week. It is late in the ultimate customers' week, because full machines leave no room. The line under the schedule compares the hours the mills run with the hours they need to break even.
- Each option ends with a first test and a pass mark. The pass marks are first guesses for the founding team to argue about.
- The money panels are simple sums over the inputs shown. The factory panel starts from the week above it, with the same changeover and cutting time. All prices in the app come from `rates15.js`. A cell is assumed to cost $800,000: three small five-axis mills, a robot on a rail, a gauge, fencing and installation. They are for comparing the options and are not forecasts.

`node src/test-vision15.mjs` checks that each step starts with what the last one handed on, that schedules never double-book a cell or lose a part, that a stopped robot stops the count, and that the sums move the right way.

The tabs are Walkthrough, Vision, Phase 1 and Simulators. Simulators holds the overnight cell, Your part (the CAD lab), the RX-5 order, the main hall, the campus and the network. The earlier concept tour is in the display and controls menu at the top right. The 3D engine starts the first time you open a live view, so Vision and Phase 1 work before it loads. If 3D isn't available, those two pages still work. Back returns to the last page and the place you had reached on it.

## RX-5 supplier failure

Open #order, or choose Simulators and then One order. Choose Full order for the complete RX-5 case or Trace the fault to begin at Q1. Use the chapter strip, individual operations, playback slider, arrow keys or Space. Orbit with the pointer. The order book includes assumptions, component quantities, STEP comparison, calendar, simulated readings and a JSON export.

## Inspect, repair and release

- #factory opens the active production line. The central ten machines are scheduled. Surrounding halls, shuttles and aisles provide context and do not increase modeled capacity. Schedule and Outage are planning previews. From Cut onward the clock follows the selected lot. It skips waiting intervals and shows representative serial operations, with an independent replay of the dock up to cutoff.
- #handoff follows the gripper, cleaning and inspection nest. #measure checks a master ring before and after the first run. Three touches locate the reference face. Sixteen wall contacts at two depths make eight opposing pairs. Click a data point or a row in Bore record to replay a measurement. Each displayed diameter adds the effective 4 mm ball diameter to an opposing span in the centered model. The release window of 96.984 through 97.016 mm includes a 4 µm margin on each side of the drawing limits. An instrument error invalidates the readings. A new check of the reference and a repeat sample are required.
- #rework shows a limited correction for a uniformly undersized seat. The calibrated-gauge scenario permits a single radial cut of 30 µm on the example serial. A large bore instead requires isolation and a new billet under a linked ID. The Decision view lets you compare available machine slots and the Route view overlays the reservation on the hall. Existing reservations for unrelated orders remain fixed. The active tray of six is released together or placed on hold.
- #spring opens the unclamping experiment. Select a diameter shift of 0, 8, 16 or 24 µm. Opposite-axis changes cancel in the mean. The guard band still applies to every pair. Deviation is enlarged 500 times in this view and stock 50 times in the repair cutaway. A second miss cancels assembly, bench and dispatch for the tray. This is a prescribed shape disturbance, not a stress model. The eight paired readings do not establish roundness, cylindricity or position.
- #bench animates the brake, two encoders and the 5 to 1 gearbox. Forward and reverse pulse counts are accumulated separately. A real acceptance test would require calibrated independent sensors and a validated load and safety plan. This visual bench assumes functioning sensors.
- cycle10.js contains the decision thresholds and playback sequence. reschedule10.js books the additional work. The initial scheduler and post-inspection scheduler simulate one order with one serial exception at a time. They assume compatible workholding, validated processes, buffers and known transfer times. The quality plan is a projection, and chapter selection navigates a replay. No part of the system is suitable for controlling machinery or releasing physical goods.

- The case assumes a previously qualified gear kit and a catalog housing. The 96 mm register must become 97 mm. The finished housing also needs three locating holes. housing7.py is the generation source for two STEP solids and the rendered meshes. The stock check reads both public files in the browser. Material certification, machining allowances, workholding and compatibility are assumed. Comparing these nominal surfaces cannot prove stock suitability.
- solver7.js generates sampled lot priority orders for each possible tray count. Calendar insertion respects protected time, transfer buffers, gear-kit arrivals and a test station. Results rank on-time units first, then final release, then cost. The simulated mill fault starts immediately before a late housing cut. Waiting locks the earlier assignments. Each alternative reserves a chosen mill for the stranded lot, freezes existing operations, then rebooks future operations. Tracks on the ten-station floor visualize movements through buffers. These paths are illustrative and use compressed time.
- Default comparison for 48 simulated drives by 22:00. All billet releases 18 on time, the stock plan releases 48. Waiting after C4 fails releases 42. C3 has only 38 minutes left before another job at 19:05, so its 54-minute cut must wait. C2 starts later than the fault but has enough room to keep the laser reservation. C1 is also feasible with a smaller margin. Choose a mill, then Ship to see the effect. Direct costs exclude overhead, freight and scrap.
- reducer7.js models a 72-tooth stationary ring, 18-tooth sun, three 27-tooth planets and a carrier. process7.js shows the shared finishing operation. fit7.js exaggerates the gap and shim together by 20 times. Simulated readings from the serial list determine foil selection and an illustrative extra laser reservation. The scheduler knows the synthetic inspection series in advance. Real measurements can require replanning.
- These mechanisms illustrate a proposed factory. They do not certify the tolerances, motion, life, performance, release or delivery of a real transmission. There is no connection to a machine, supplier or production AI.
- test-solver7.mjs covers all 54 order settings and 162 alternative mill choices. Other tests check housing equivalence, gear kinematics, cuts, probe motion, shim acceptance and CAD measurements.

## CAD lab

Open #cad for the one-part journey. The bulk robot wrist remains at #batch, the production campus at #production and the free floor at #explore. Use a recent WebGL 2 browser with HTTP, workers and WebAssembly enabled. Files stay on the device. No AI service, factory controller or supplier receives them.

- cad-reader.js measures STEP/STP using the local occt-import-js worker, STL using meshcheck.js and OBJ via a limited face reader. Mesh units are millimeters. Input limits are 16 MiB and 200,000 triangles. Use one closed, consistently oriented body. Review is required for geometry outside the modeled envelope. The STEP runtime is dynamically loaded from assets/occt. Its notices, licenses and replacement instructions are alongside the runtime.
- geometric7.js measures bore groups, stepped surfaces, annular grooves, projected access from six directions and candidate flats. checks7.js derives illustrative inspection targets from available geometry. Choose a feature in Analysis and continue to Inspect. Simulate Gauge error or Part defect. Both start with the same failed sample. The optical station then checks a known scale, verifies its reading and repeats the selected measurement. A confirmed defect stops shipping. Limits, readings and the gauge correction are simulated. No drawing tolerance is inferred. A simple width check remains available for parts with no recognized circular features.
- form-model.js and form-weights.js predict a shape family from geometric features. train-form.py reproduces the small model from synthetic training examples with Python and scikit-learn. Evaluation on synthetic shapes does not establish capability on production designs.
- route6.js screens four processes, estimates material, compares nine schedules against background work and checks rail endpoint reservations. It assumes intermediate buffers, nominal processing rates and fixed equipment qualifications. Hall proposals use earliest feasible next stations. These are scenario estimates with no guarantee of global optimality.
- part-console.js manages the timed presentation, job history, quality hold and JSON export. part-world.js stages the cameras. trace6.js and fabrication.js share illustrative sections of the imported mesh. transfer-line.js, inspection6.js and loadout.js handle the shuttle, simulated optical check and dock.
- Run `npm test` with Node 22 or later after installing dependencies. Example CAD is in assets/examples. make-samples.mjs regenerates the two STL fixtures. To see the metal build, select the impeller and change PA12 to 316L.

The demo displays the submitted mesh at a normalized scale. Process geometry is illustrative. It omits full access, tool, clamp, support, collision, tolerancing and process physics checks. The time breakdown excludes freight and extra work caused by gauge troubleshooting. No production instructions or actual measurements are generated.

## Overnight cell

Open #cell, or choose Simulators and then Overnight cell. Two to four mills share one robot on a rail, a gauge and two carts. An order placed at 17:00 is cut, measured and packed with nobody on site. The bracket BM-110 is loaded at first. Open your own model under Your part and choose **Make a batch overnight** to use it here.

- Set quantity, material, tightest limit, number of mills and queue position. The finish time comes from the full simulated night. The price is a rough estimate, and the day-shift figure assumes the same mills with people from 08:00 to 17:00.
- **Follow** slows down for each robot trip and hurries through the waiting. **Skim the night** plays everything in 80 seconds. The plan at the bottom is also the time slider.
- **Break a cutter**, **Change the design** and **Stop it correcting** act at the current minute. Everything finished before that minute stays as it was, and the cell plans the rest again. A mill that stops at night waits for a person at 08:30.
- A larger bore can be cut from finished parts, so the cell recuts them. A smaller one cannot, so it stops loading, waits 12 minutes for an engineer and starts the count again.
- Quality shows each measured part beside the size it would have had without correction. The cell fits one wear rate to every reading from every mill and uses it to aim the next cut. Decisions lists what the cell and the people did, with the reason.
- cell14.js holds the simulation and has no drawing code. cell-world14.js draws exactly what it reports, cell-ui14.js holds the controls and cellvoice14.js the narration. `node src/test-cell14.mjs` runs 277 nights and checks that no machine does two things at once and that interfering never changes the past.
- Wear rates, spreads, trip times and prices are assumptions, not data from a real cell. The model treats fixtures, programs and the first part as already approved by people. Mills share one cutter-life figure, chips and coolant are ignored, and the robot, gauge and carts never fail.

## Scene guide

- app.js controls the player, interactions, scenario and capacity allocation.
- film.js holds the guided sequence and engineering notes. Chapter lengths are in seconds.
- render.js stages the cameras and lighting and provides the adaptive rendering pass.
- parts.js models the Q1 adapter in millimetres and exports meter-scale instances. The inspection challenge has a deliberately defective double-cut variant.
- arm.js, mill.js, print.js, bench.js and logistics.js implement individual mechanical stations. The bench consumes the exact same polymer geometry as printer 02.
- hall.js builds the factory shell. flow.js represents the material dependencies above the floor. The curves illustrate precedence and are not robot paths.
- network.js embeds geographic and night light data. Its three locations and the monthly quantities are hypothetical.

## Scope

This is a browser-based concept simulation. It provides no manufacturing commands or engineering certification. All times, capacities, inspection examples and trial measurements are illustrative. The experience uses WebGL 2 and local static assets. Use Listen or M to start or mute sound. The arrow next to it opens a transcript and separate faders for the factory and AI guide. V replays the current clip, D tells you more and C toggles captions.

## Narration and spatial audio

The guide has 485 recorded lines, about 81 minutes in one synthetic voice. They were generated once with ElevenLabs from scripts written for this simulator, and they ship as static files. The page never calls a speech service, needs no key and sends nothing out.

[guide11.js](src/guide11.js) picks the main line for the active view, material, machine, fault or inspection result. [insight12.js](src/insight12.js) lists deeper lines that are true in that same state. [narrator12.js](src/narrator12.js) decides what comes next:

- A change of subject cuts to the new subject.
- While you stay on an open view, the guide continues through every deeper line it has not told you yet, then stops.
- In a guided shot, a deeper line plays only when enough of the shot is left for it.
- Press D, or Tell me more in the audio panel, to skip to the next line.

The guide cannot answer questions, and it does not speak dimensions or names from an uploaded file. Captions follow the measured end of each phrase in the recording.

Animation pacing allows the main line to finish during normal playback. At speeds above 1× the voice stops and the factory keeps playing. Pausing a running scene pauses its line. Navigating manually or selecting Replay can narrate a still view.

Factory sounds combine 45 short recordings of real machines, tools and rooms with a quieter modeled layer that follows load. [score11.js](src/score11.js) decides what is running. [factory-audio12.js](src/factory-audio12.js) places up to 11 machines around the listener by their position in the view, with distance filtering and separate room responses for a hall and a lab. Different room recordings play on the left and right. The factory drops around speech while the guide talks. Headphones: 3D sound in the audio panel adds front, back and height cues. The recordings are illustrative. They are not the specific machines shown.

## From CAD lab to Production

After the CAD lab schedules a part, Follow it on the production floor opens the campus with that part among the bulk order. It keeps the hall, stations and times the CAD lab reserved, and the bulk order is planned around it. The part uses its imported mesh, enlarged for visibility, with an amber marker. A part that fails inspection stops at the inspection hold.

## Asset credits

FORGE brand assets provided by the project owner. Three.js is MIT licensed. Manrope and IBM Plex Mono are provided under the SIL Open Font License. Factory recordings are Creative Commons Zero clips from the FSD50K dataset, credited by author. See assets/credits.txt for license texts and the list of recordings. Geography uses Natural Earth public domain data. Night lights use NASA Earth Observatory Black Marble 2016.

## Version 4 | Factory floor

- Open #explore for the factory floor. Direct views #flow, #aisle and #campus start on order routing, the dispatch aisle and the expansion model.
- dispatch.js builds a discrete schedule for 18 machines, 9 shared rail arms and 320 floor tiles. Each job has process windows, buffered handoffs and timed crossings. The scheduler keeps 27 initial jobs, plans the selected lots, then fills available windows with 32 more jobs. The machine outage comparison keeps the target station fixed in the wait scenario. A tile outage changes the allowed paths.
- Run `npm test` from the project root to check all three product plans, normal and surge quantities, machine and tile outages, and the waiting alternatives.
- works.js drives cameras, machine states and transfers from the schedule. field.js builds the hall, traces the reserved paths and illustrates a nine-hall campus. The center hall executes the schedule. Neighboring halls and inter-hall traffic illustrate the possible layout.
- banks.js, powder.js, flex.js, outbound.js, rail.js and human.js draw the machines, handling equipment and general-purpose robots. floor-ui.js contains the planner, playback controls, station selection and transfer timeline.
- The model assumes independent station buffers and prepared process plans. One carrier represents a batch. Timings use a compressed model clock, and the shots in Follow order sample key steps. The equipment animations illustrate operations and omit validation, tooling constraints, safety guarding and other details required to implement a physical cell. Floor routing is a heuristic with no global optimality guarantee. No customer data, external machine instructions or real plant connections are used.


## Version 5 | Order to dispatch

Open #batch. Submit the WR-204 sample for an automatic tour. Open #production for a working campus before release or #surge for the rush order in progress. Explore keeps the detailed single-hall simulation and connects to Production through Live campus.

- production.js controls the six phases, local file selection, playback, material choices, program review, queue comparison, snapshots, lot tracking and dispatch manifest. Inspect STL measures a local triangulated mesh in millimeters. STL review is separate from the authored assembly example. No file is submitted to a server.
- cad-lens.js models the motor, mounting flange, cover, fasteners, feature review, tool path and assembly motion. meshcheck.js reads binary and ASCII STL with a 16 MiB and 200,000-triangle limit. It reports bounds and mesh checks. It cannot infer an engineering drawing, material or fit.
- surge.js computes two schedules for the same incoming demand. Work released before the order keeps its bookings. The fixed queue also preserves future bookings over the modeled 12-hour horizon. Adaptive priority can move those flexible jobs. This is a greedy earliest-completion heuristic and assumes those delays are permitted. Every lot has six operations, five transfers and an evaluation of each eligible hall. Material arrivals limit release. The model uses independent buffers, assumes in-stock motors, polymer and screws, and omits scrap, capacity qualification and supplier uncertainty.
- Test supply can hold preforms and delay replenishment. The 2,400-wrist default starts with 960 preforms, 480 raw blanks and two replenishments of 480 blanks each. The adaptive schedule releases the last lot at 639 minutes versus 1,109 in the fixed queue. Rejecting preforms and delaying arrivals 240 minutes pushes the adaptive schedule to 1,132 minutes. All numbers are simulation inputs or results, not operational commitments.
- orchestra.js and director.js frame the work. Shots reference scheduled operations and handoffs. atlas.js, transit.js and fleet-parts.js draw nine live halls, rail movements, tile carriers and occupied fixtures. Each station holds twelve enlarged positions. Geometry variants count shape and dimensions, excluding color, orientation and production state. Variations in background work are procedural. A transfer carrier represents a lot. loadout.js shows the closing shipment.
- The CAD review, training, process qualification and machine programming are explanatory simulations. No production AI, supplier, motion controller or ERP connection is used. Never execute illustrative instructions on real equipment.
- npm test runs the single-hall suite and the multi-hall suite. The latter compares 360 schedules across order sizes, stock choices, supply delays and hall outages. It checks machine and rail conflicts, handoff ordering, the assembly join, material availability, camera subjects, background demand and dispatch totals. npm run build regenerates the hosted bundle.

