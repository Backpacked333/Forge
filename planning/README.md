# FORGE • Factory 01

An interactive concept study of how reservable manufacturing capacity might work, from a machined camera adapter to a network of qualified suppliers. The standalone edition works offline. Open `../dist/planning/index.html` directly in a WebGL 2 desktop browser with hardware acceleration enabled. The release does not require a server, an account or a software installation.

## Guided order

Start on Order. The amber Play control runs the simulated repeat job, including a mill outage, a planned spare, and one failed inspection. The chapter buttons let you take over. Try clicking the STEP filename to load a conflicting revision, or select a blocked cell. In Validate, compare eight plans against 95% on-time service. Change yield, pickup and spare count. On Inspect, click the slot reading to test a separate 8.09 mm borderline measurement. Compare the run with and without an extra start and export the order record.

Use the 2D control beside the view to switch to an animated plan at any time. The clock and order settings carry across. If WebGL 2 is absent, the app starts in the guided 2D order with the 3D exploration controls hidden.

The part is a procedural dimensional study. No private data, CAD uploads, external APIs, live AI model, real order submission or machine commands are involved. The route search uses explicit constraints and binomial probabilities. Factory props are enlarged to illustrate the process. The order clock scales each stage separately to keep short operations visible. Inspection bands and approval states are fictional. Production release in the demo is illustrative.

## Explore the factory

Choose Factory to open the original free-roaming 3D scene.

1. Select **Play film** on the overview. The 14 shots are rendered live. Sound is optional. Space pauses the film, arrows skip shots, and Escape returns to the plant.
2. Choose **Engineering → Inside CNC**. Use the separation slider while the machine runs. Select a numbered marker. Return to **Part lab → Fit** to open the optical assembly.
3. Choose **Capacity**. Start with four lots and two prequalified cells, then raise qualification to four. Select D and run the day. Inspection serializes the lots. At 13:00 availability, D waits 45 minutes for the instrument and finishes at 15:26. Trial approvals only affect this experiment.
4. In **Network**, try automatic routing with two sites and a 17:00 deadline. Then enable the third site. Approval for revision C changes whether the system can consider it.
5. **Run a shift** takes four decisions. Compare all 81 plans afterward and replay a decision. The two shifts use different margins, inspection constraints and repair times.
6. **Economics** compares an owned facility with partner production under equal service assumptions. Try High-return case and Expensive external bid. The standby fee test holds throughput fixed. Any lost production or cost of promising dedicated capacity has to enter the assumptions separately.

## Controls

Drag to orbit, right-drag to pan and scroll to zoom. Select a machine or label for station cameras. The walking icon enters a free walkthrough with WASD and drag. This camera has no physical collision model. H hides the interface, L toggles floor labels, F plays the film from home, G opens render settings. A double-click restores hidden controls. Use the moon icon for lighting. The soundscape starts muted.

Auto balances pixel density and motion. Motion uses a simpler rendering path. Retina and Ultra favor fine detail, with respective canvas budgets of 5.76 and 8.39 million pixels. The actual frame rate depends on the display and GPU. The performance readout measures animation callbacks. It is not a hardware benchmark. Advanced image effects require floating-point render target support. Tiled PNG export centers the scene without interface panels at 6,144 pixels along its long edge. Some embedded viewers prevent downloads. Open the standalone HTML directly in that case.

## Modeling limits

This is a fictional, industrial visualization based on the FORGE study. All factory locations, approvals, personnel, part geometry, warehouse traffic, costs and order outcomes are illustrative. The models are not engineering drawings. No controller, sensors, external data streams, telemetry or supplier systems are connected.

The guided order is a clean run for 12 accepted parts, from 08:00 to dispatch readiness at 13:56. The example $524 contribution excludes payroll and overhead. The annual model accounts for yield and payroll. Its partner case holds the shipped volume constant for a like-for-like service comparison. The illustrative polymer equipment and mobile carts are optional expansion concepts. The site planner includes only sites shown as available and approved. Its courier times differ deliberately from the order tour's fixed carrier pickup.

The planning clock, animated machine cycles, staffing experiment, regional decision and two shift games are separate experiments. Markers indicate scheduled batch locations. The meshes and moving crews illustrate repetitive local operations. The animation compresses cutting, uses progressive feature reveals and simplifies fluid motion. Robot movements, tooling and guarding are illustrative and are unsuitable as engineering or operating instructions. The 3D study does not establish actual robot reach, validated tolerance, throughput, cost, safety or staffing requirements.

## Rebuild

From the project root, use Node.js 22 or later. Tested on Node 24. The initial package install requires registry access or a populated npm cache.

```sh
npm ci
npm run test:planning
npm run build
```

Open `../dist/planning/index.html`. The source bundle includes a copy for convenience. Build and distribution notices are under notices/. Fonts, scripts and runtime notices are also embedded in the standalone HTML.

## Source guide

- adapter.js and viewer.js build the dimensional model, surface shaders and projected dimensions.
- order.js and order.css implement the guided story. order-model.js and planning.js calculate lead times, yield, route eligibility and measurement outcomes.
- motion.js builds lower-detail rigid meshes for slow devices. The Auto profile keeps full detail where frame timing permits. Use Retina or Ultra to force high fidelity.
- venture.js includes the AI investment and shared-capacity experiments. The additional *-check.mjs suites exercise these studies, route optimization, inspection and production scheduling.


- app.js, skin.html and brief.js implement the interface, chapter clock, overlays and order narrative.
- stage.js creates scenes, camera transitions, reusable geometry, projection, rigid batching and image export. lighting.js, surfaces.js and finish.js implement the HDR workshop, sampled finishes, contact shading, reflections and selective optical blur.
- mills.js, hall.js, line.js, logistics.js and crew.js implement moving machinery, architecture, people, gauges and process stages.
- design.js defines shot tracks, engineering callouts and the delivery choice. network.js draws the schematic district. sound.js builds the audio graph.
- capacity.js and shift.js simulate day plans and operational choices. calc.js models 84 monthly cash flows.
- queue.json contains the 48 precomputed policies imported from route_queue.csv. The original seeded experiment is included as route_queue.py and uses the Python 3.10+ standard library. Run it only to regenerate the CSV. The field mapping and consistency test are in verify.mjs. A run uses 12 replications per policy.
- verify.mjs checks schedules, shipment alternatives, game endings, research imports and financial benchmarks. It is independent of browser rendering.
