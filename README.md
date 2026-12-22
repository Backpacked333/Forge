# FORGE World

The vision for FORGE, a factory that takes in a design and sends out a finished part with nobody in the building. It is research and ideation, shown as things you can work with your hands.

- **The walkthrough** (`/world/`) follows one small aluminium part, in the same dark hall and with the same machines as the simulators. A wind turbine has stopped because a mount cracked. You find the fault, read the file, grip the block, quiet the cutter, measure the seat, try to break the night shift and turn the blades again. Then you stand in front of three ways to start the business, and see what it could become.
- **The Vision and Phase 1 pages** make the same argument in words and sums: the goal, the problem, the seven decisions between a file and a box, and three ways to start.
- **The simulators** are the working models behind it: an order walkthrough, an overnight cell, a factory floor, CAD inspection and capacity planning.

## Run the downloaded copy

Use Node.js 22 or newer and a browser with WebGL 2 and hardware acceleration. The project includes a Node 24 version pin for nvm. In a terminal, open the folder containing this README and run

```sh
npm start
```

The ZIP includes a built copy, so the preview works before installing packages. The terminal prints the local URLs. Press Ctrl+C to stop the server. If you only want to preview the site and already have Python 3, you can also run `python3 -m http.server 5173 --bind 127.0.0.1 --directory dist`.

| Open | Try this |
| --- | --- |
| [Walkthrough](http://127.0.0.1:5173/world/) | Take the walk with your hands on it. Or choose **Play it for me** and watch. |
| [Vision](http://127.0.0.1:5173/) | Hand a step to software and watch the waiting move. Then follow one part through all seven steps. |
| [Phase 1](http://127.0.0.1:5173/#phase1) | Try each option, then switch from first customers to ultimate customers. |
| [Order walkthrough](http://127.0.0.1:5173/#order) | Choose **Full order** to follow the RX-5 or **Trace the fault** to start at inspection. |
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

The first install needs access to the npm registry or a populated npm cache. Edit files in `src/`, `world/` or `planning/`. The development server rebuilds on save. Refresh the browser after the terminal reports an update. If port 5173 is occupied, set the `PORT` environment variable before starting the server.

| Command | Purpose |
| --- | --- |
| `npm run test:quick` | Check CAD reading, the manufacturing cycle and the guide. |
| `npm test` | Run all factory, 3D world and planning test scripts. |
| `npm run test:planning` | Run the planning tests only. |
| `npm run test:browser` | Open the built site in Chromium, check every view and every scene of the 3D world, the vision and all three Phase 1 demos, and walk through the order and CAD inspection. |
| `npm run build` | Build the production site, the 3D world and the standalone planning page into `dist/`. |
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
| Walkthrough | [world/README.md](world/README.md) explains how a scene is made. [main.js](world/src/main.js) is the journey, [scenes/](world/src/scenes/) holds one file for each place, [sim/](world/src/sim/) the sums behind them, [models/](world/models/) the scripts that build every object |
| Navigation, layout and 3D rendering | [app.js](src/app.js), [index.html](src/index.html), [style.css](src/style.css), [render.js](src/render.js) |
| Vision and Phase 1 | [vision15.js](src/vision15.js) holds the words, sources and sums. [vision-ui15.js](src/vision-ui15.js) and [phase15.js](src/phase15.js) draw the pages, [vision15.css](src/vision15.css) styles them, and the pictures are in [assets/vision](src/assets/vision/). |
| Shared look | [shell13.css](src/shell13.css) for every mode's type, buttons and player, [look13.js](src/look13.js) for shadow and lens, [look15.js](src/look15.js) for the light inside the halls, [grounds13.js](src/grounds13.js) for the campus outside the halls |
| CAD import and geometry | [cad-reader.js](src/cad-reader.js), [cad-lens.js](src/cad-lens.js), [sample files](src/assets/examples/) |
| Order walkthrough and routing | [order7.js](src/order7.js), [solver7.js](src/solver7.js), [process7.js](src/process7.js) |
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
- The 3D world's models are built by the Blender scripts in `world/models/`. Its narrator's lines are in [world/src/voice.js](world/src/voice.js), and `node world/tests/voice.mjs` checks that each recording still matches words on screen.
- `python3 train-form.py` rebuilds the synthetic shape classifier with NumPy and scikit-learn.

## Deploy a copy

On Vercel, import the repository and choose **Deploy**. [vercel.json](vercel.json) holds the build settings. Choose `main` as the production branch.

For any other static host, use `npm ci` followed by `npm run build` on a Node 22+ build host. Publish the contents of `dist/` at the web root with directory index support. Serve `.wasm` files as `application/wasm`. The hash routes share the same main page. Keep the `world/` and `planning/` subdirectories and the asset tree intact.

Preserve the [asset credits](src/assets/credits.txt), the 3D world's credits (`world/assets/CREDITS-*.md`, shown at `/world/credits.html`), [CAD engine notices](src/assets/occt/NOTICE.txt) and [planning dependency notices](planning/notices/) when redistributing.
