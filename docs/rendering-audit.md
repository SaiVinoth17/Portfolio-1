# Aevion rendering audit follow-up

Baseline d93639b on feat/aevion-ai-v2. The deployed site served different bundles. Evidence is from the earlier audit, before these fixes. Keep footage, raw traces, the viewer and comparison images outside Git.

## Evidence and regression checks

- G01. City pins remained visible after return in two runs. Zoom, open a project, close it and replay. Confirm there are no visible or focusable city markers on the frost.
- G15. After simulated context loss only the canvas received the non-bubbling event. The reader was still missing ten seconds later. On an isolated build, lose context at the entry, glass and map, then verify the reader and Play recovery without reloading.
- G02–03. Long frame gaps stretched the opening. At glass arrival the branch submitted 207 draws versus 26 near the midpoint. Test visible-time travel with a background pause and an 800 ms stall, verify asset readiness, measure first glass arrival separately and check backfaces in motion.
- G04. The late map fell to 271 × 152 inside a 437 × 245 output. Check the scene dimensions in window.__AEVION_QUALITY__ on entering and exiting the map under pressure. Compare roof edges at equal zoom. Check the UHD frame budget on a physical GPU before raising floors further.
- G05–11. Review hand exposure, hold contrast, red entry, burning edges, late sheets, portal radius, cloud clearance and beacon onset in both directions. Preserve the original copy and project assets.
- G12–14. Test adjacent project controls, keyboard focus, escape and replay. Keep the city-only dock and verify actual preview cache headers before changing deployment policy.

## Limits

The audit paired 101 distinct desktop captures per site and 19 extra positions. Only 94 regular pairs met the timing rule. The ruler jump and missing mid-hold frames prevent a continuous comparison. The regular sweep used reduced DPR on Chromium SwiftShader. A separate Ultra opening reached 3840 × 2160 in both scene and output. Neither observation establishes hardware FPS or visual parity. Phone and tablet views were emulations. No supplied HAR or original recordings were available.
