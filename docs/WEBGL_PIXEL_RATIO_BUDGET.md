# Mobile WebGL pixel ratio budget

Before this PR the game scene used the device pixel ratio (DPR) selected by react-three-fiber. On a DPR=3 handset, the drawing buffer can be 9x the CSS pixel area, reducing FPS and increasing power use.

The gameplay `Canvas` now caps DPR to 1.5, where R3F clamps to the device's actual ratio when lower. It keeps UI/card geometry unchanged; only the GPU render buffer resolution is affected.

Before merging:
- Browser QA on a high-DPR Android device and iPhone.
- Compare `window.__TRUCO_PERF__` frame time/FPS and actual legibility of card indices.
- Check 1v1 and 2v2, especially cards in POV and selected/clicked cards.
- If card text is too soft, consider a graphics-quality-dependent cap rather than reverting optimization outright.

No QA performance measurements are claimed in this PR.
