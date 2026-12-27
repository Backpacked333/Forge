# FORGE World

The vision for FORGE, a factory that takes in a design and sends out a finished part with nobody in the building. It is research and ideation, and not a product. It shows life today beside life after FORGE, the road from the first step to the moonshot, and how each piece would work.

- **The Vision page** (`#vision`) opens the site. One made-up valley lives the same 90 days twice, with the same breakdowns: once as things are, and once with FORGE at any of four stages. Then come why parts take weeks, how the loop works, three first steps, the road to a hall near everyone, and what it is worth.
- **The front door** (`#part`) is a model of how FORGE would read a design. It takes a part of your own. It shows how the part would be held and cut, a rough price, what a machinist would worry about, and what it would have to ask you first. The file is read in the browser and never leaves it.
- **The repair demo** (`#repair`) follows a broken arm and its 1994 spec sheet to a new part. It decides, size by size, whether to believe the paper, the part or the owner. The part and its scan are made up.
- **The walkthrough** (`#walk`) is the guided way in. It follows one order of 48 gearboxes from a cancelled delivery to a truck, then the three ways to start the business, then what it could become. Every step ends with the question the next one answers. The pictures are the simulators themselves, so any step can be taken over.
- **The Phase 1 page** (`#phase1`) lets you try each of the three ways to start and change every assumption.
- **The simulators** are the working models behind it: one order, an overnight cell, a factory floor, CAD inspection and capacity planning.

## Run the downloaded copy

Use Node.js 22 or newer and a browser with WebGL 2 and hardware acceleration. The project includes a Node 24 version pin for nvm. In a terminal, open the folder containing this README and run

```sh
npm start
```

The ZIP includes a built copy, so the preview works before installing packages. The terminal prints the local URLs. Press Ctrl+C to stop the server. If you only want to preview the site and already have Python 3, you can also run `python3 -m http.server 5173 --bind 127.0.0.1 --directory dist`.

| Open | Try this |
| --- | --- |
| [Your part](http://127.0.0.1:5173/#part) | Choose a STEP, STL or OBJ file, or one of the five samples. Pick a step to see the part tilt and turn over. The impeller is the hard one, and the sensor box has mistakes for the checks to find. |
| [Broken part](http://127.0.0.1:5173/#repair) | Choose where the arm snapped and how far the bore wore. Follow the eight steps, try “Copy what arrived”, answer the owner’s question and download the new sheet. |
| [Walkthrough](http://127.0.0.1:5173/#walk) | Choose **Start with sound**. Try the choices on the way, open **How it works**, or take over the live controls. |
| [Vision](http://127.0.0.1:5173/) | Hand a step to software and watch the waiting move. Then follow one part through all seven steps. |
| [Phase 1](http://127.0.0.1:5173/#phase1) | Try each option, then switch from first customers to ultimate customers. |
| [One order](http://127.0.0.1:5173/#order) | Choose **Full order** to follow the RX-5 or **Trace the fault** to start at inspection. |
| [Overnight cell](http://127.0.0.1:5173/#cell) | Place an order at 17:00, start the night, then break a cutter or change the design while it runs. |
| [Factory floor](http://127.0.0.1:5173/#explore) | Explore the machines and transport system. |
| [Measurement](http://127.0.0.1:5173/#measure) | Select an individual bore reading to see how the probe took it. |
| [Capacity planning](http://127.0.0.1:5173/planning/) | Run the earlier production and supplier simulation. |

Use HTTP for the factory so the browser can load the CAD worker, WebAssembly and audio. No service accounts, API keys or hosted backend are required.

## Edit the project or run a fresh clone

Stop the preview if it's running. Run these commands in the project root.

```sh
npm ci
npm run dev
```

The first install needs access to the npm registry or a populated npm cache. Edit files in `src/` or `planning/`. The development server rebuilds on save. Refresh the browser after the terminal reports an update. If port 5173 is occupied, set the `PORT` environment variable before starting the server.

| Command | Purpose |
| --- | --- |
| `npm run test:quick` | Check CAD reading, the manufacturing cycle and the guide. |
| `npm test` | Run all factory and planning test scripts. |
| `npm run test:planning` | Run the planning tests only. |
| `npm run test:browser` | Open the built site in Chromium, check every view and every step of the walkthrough, the vision and all three Phase 1 demos, and go through the order and CAD inspection. |
| `npm run build` | Build the production site and the standalone planning page into `dist/`. |
| `npm start` | Serve the most recent build locally. |

The browser tests use the copy in `dist/`, so build first. Install their browser once with `npx playwright install chromium`. GitHub runs every test and the build on each pull request and on pushes to `main`.

## Make it your own repository

The folder has no Git history, remote or deployment configuration. Run the following once inside the extracted folder to start a new repository. Review the staged files before committing.

```sh
git init -b main
git add .
git status --short
git commit -m "Import FORGE World v11"
```

The included `.gitignore` keeps local secrets, installed packages and the prebuilt `dist/` directory out of Git. Commit the lockfile and all of `src/assets/`, including the CAD engine and audio. A fresh clone can recreate both demos from the tracked source. Keep private customer designs outside this project.

## Find the code

| Area | Start here |
| --- | --- |
| Walkthrough | [walk16.js](src/walk16.js) holds the steps, their words, the choices and the sums behind them. [walk-ui16.js](src/walk-ui16.js) plays them over the simulators and [walk16.css](src/walk16.css) styles them. `node test-walk16.mjs` checks the words against the simulation. |
| Front door | [reach17.js](src/reach17.js) works out which surfaces a straight tool can reach, [check17.js](src/check17.js) measures corners, gaps and walls, [plan17.js](src/plan17.js) turns that into steps, questions and a price, [door17.js](src/door17.js) and [door17.css](src/door17.css) draw the page, and [view17.js](src/view17.js) shows the part. `node test-door17.mjs` and `node test-check17.mjs` check it on shapes with known answers. |
| Repair demo | [arm18.js](src/arm18.js) draws, wears and snaps the arm, [repair18.js](src/repair18.js) reads the sheet, lines up the scan, measures and rebuilds, [repair-ui18.js](src/repair-ui18.js) and [repair-view18.js](src/repair-view18.js) show it. `node test-repair18.mjs` checks it. |
| Navigation, layout and 3D rendering | [app.js](src/app.js), [index.html](src/index.html), [style.css](src/style.css), [render.js](src/render.js) |
| Life now and after | [life19.js](src/life19.js) holds the valley, its breakdowns, the four stages, the road and the value. [life-view19.js](src/life-view19.js) draws the valley twice, [life-ui19.js](src/life-ui19.js) runs it, and [road19.js](src/road19.js) lays out the road and the value. `node test-life19.mjs` checks it. |
| Vision and Phase 1 | [vision15.js](src/vision15.js) holds the words, sources and sums. [vision-ui15.js](src/vision-ui15.js) and [phase15.js](src/phase15.js) draw the pages, [vision15.css](src/vision15.css) styles them, and the pictures are in [assets/vision](src/assets/vision/). |
| Shared look | [shell13.css](src/shell13.css) for every mode's type, buttons and player, [look13.js](src/look13.js) for shadow and lens, [look15.js](src/look15.js) for the light inside the halls, [grounds13.js](src/grounds13.js) for the campus outside the halls |
| CAD import and geometry | [cad-reader.js](src/cad-reader.js), [cad-lens.js](src/cad-lens.js), [sample files](src/assets/examples/) |
| One order and its routing | [order7.js](src/order7.js), [solver7.js](src/solver7.js), [process7.js](src/process7.js) |
| Floor, machines and surge demand | [works.js](src/works.js), [floor-ui.js](src/floor-ui.js), [production.js](src/production.js), [surge.js](src/surge.js) |
| Overnight cell | [cell14.js](src/cell14.js) simulates the night, [cell-world14.js](src/cell-world14.js) draws it, [cell-ui14.js](src/cell-ui14.js) holds the controls |
| Transfer, inspection and correction | [cycle10.js](src/cycle10.js), [handoff10.js](src/handoff10.js), [metrology10.js](src/metrology10.js), [repair10.js](src/repair10.js), [reschedule10.js](src/reschedule10.js) |
| Shipment and dispatch | [shipment7.js](src/shipment7.js), [dispatch.js](src/dispatch.js) |
| Narration | [guide11.js](src/guide11.js), [insight12.js](src/insight12.js), [narrator12.js](src/narrator12.js), [recordings](src/assets/voice/) |
| Factory sound | [score11.js](src/score11.js), [sounds12.js](src/sounds12.js), [factory-audio12.js](src/factory-audio12.js), [recordings](src/assets/sound/) |
| CAD part on the campus | [own-part12.js](src/own-part12.js) |
| Standalone simulator | [Planning guide](planning/README.md), [planning/app.js](planning/app.js) |
| Build, preview and tests | [src/build.mjs](src/build.mjs), [scripts/](scripts/), [browser tests](tests/browser/), [GitHub checks](.github/workflows/checks.yml) |

Read [SIMULATION.md](SIMULATION.md) for controls, modeled assumptions and limitations. The browser simulates decisions and measurements. It does not control physical equipment or certify manufactured parts.

### Optional regeneration

The project includes all generated examples and model weights. No Python setup is needed for development. To intentionally regenerate those files, run the relevant script from `src/` after installing the npm dependencies.

- `node make-samples.mjs` creates the STL fixtures.
- `python3 housing7.py` rebuilds the RX-5 geometry with NumPy and `cadquery-ocp==7.7.2`.
- Narration was recorded with ElevenLabs. To change a line, edit its script, record it again and update its entry in `src/voice-map12.js`. `node test-guide11.mjs` checks every file against its script length.
- `python3 train-form.py` rebuilds the synthetic shape classifier with NumPy and scikit-learn.

## Deploy a copy

On Vercel, import the repository and choose **Deploy**. [vercel.json](vercel.json) holds the build settings. Choose `main` as the production branch.

For any other static host, use `npm ci` followed by `npm run build` on a Node 22+ build host. Publish the contents of `dist/` at the web root with directory index support. Serve `.wasm` files as `application/wasm`. The hash routes share the same main page. Keep the `planning/` subdirectory and the asset tree intact.

Preserve the [asset credits](src/assets/credits.txt), [CAD engine notices](src/assets/occt/NOTICE.txt) and [planning dependency notices](planning/notices/) when redistributing.
