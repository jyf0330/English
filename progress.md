Original prompt: Build a runnable harbor task demo with P0 letter collection/spelling and P1 lens semantic-fragment repair. Audit first, plan, implement without overbuilding, self-test, and report.

## Progress

- Audited workspace: empty generated directory except `.omx`; not a Git repository; Node/npm available.
- Chosen stack: minimal Vite + TypeScript + Phaser 3, matching Phaser official quick-start guidance while avoiding interactive template prompts.
- Implemented initial project files, word data, and single-scene harbor demo.
- Fixed centered hit areas for Phaser containers after Playwright showed title button was visible but not clickable.
- Fixed harbor movement in `idle` phase after Playwright showed the player could not approach the question marker.
- Hardened P1 lens input to tolerate duplicate key events by matching the target word one character at a time.
- Fixed task acceptance confusion: `127.0.0.1:5174` was occupied by a different local app, so the demo now defaults to `127.0.0.1:5175`; clicking the yellow question marker opens the task prompt directly.
- Fixed question-marker click affordance: the visible "点击接任务" hint now sits inside the clickable area, and centered container hit areas use Phaser's actual local input coordinates.
- Added report at `docs/P0_P1_PORT_DEMO_REPORT.md`.
- Verified with `npm run build` and full Playwright mainline flow.
- Verified the click regression with Playwright: title start -> click hint text opens `task_prompt`, then clicking "接取" enters `p0_collecting_letters`.
- Ran one complete headed-browser playthrough: start, accept task, collect 20 letters, spell `gate/port/ship/dock/safe`, repair all 5 P1 fragments, and reach `phase=completed`. Artifacts are under `output/manual-browser-run/`.

## TODO

- Optional next pass: replace placeholder rectangles/text with final art assets.
- Optional next pass: add a reusable test script if this demo becomes a maintained project.
