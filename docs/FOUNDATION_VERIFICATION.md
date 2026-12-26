# Single-master foundation — current verification

Package-driven build functionality was subsequently added under a new owner instruction. This document retains the foundation milestone evidence; current intake/production-project verification is in [PACKAGE_BUILD_VERIFICATION.md](PACKAGE_BUILD_VERIFICATION.md). The foundation fixture is not a production input fallback.

This report supersedes the earlier three-composition milestone evidence. The latest CEO correction authorizes **one 16:9 long-form master only**. Steps 1–2 remain the bounded scope; canonical `CREATIVE_PLAYBOOK.md` reconciliation and owner visual acceptance remain pending. No playbook was reconstructed or production episode ID assigned.

## Delivery and development preview

`CalendarWorkflow-16x9` is the only registered composition: **1920×1080, 30 fps, 900 frames**. Dedicated vertical registration/layout code is removed; Shorts extraction belongs to the owner's downstream YouTube workflow. Shared components, generic scene contracts, deterministic state, reference language and topic/domain flexibility remain intact.

Start Studio with `npm run studio`; use the local URL printed by the server. For the optional development check, set Studio input props to `{"previewMode":"phone390","showGuides":false}`. Restore `"previewMode":"master"` for normal viewing. Phone390 is a Studio-only mode, not a composition or deliverable. It contains the entire master at 390×219.375 canvas display pixels. Studio zoom may additionally scale these pixels on your monitor; this is not a physical-device measurement.

The guard enables Phone390 only when `isStudio && !isRendering`. Rendering/non-Studio contexts always select the master, even if input props request Phone390. No additional dependency or alternate export pipeline was added.

## Actual checks performed

`npm run check` completed with exit code **0** after the single-master changes:

- Project build: passed for nine reusable packages and Studio.
- Separate no-emit typecheck: passed.
- Lint: passed.
- Deterministic tests: **14 passed, 0 failed/skipped**.

Tests cover timeline quantization/overlaps and invalid inputs, arbitrary-frame/reverse-seek action evaluation, Unicode typing, essential focus bounds for all 900 frames, authored override precedence, clipped/scrolled focus projection, request/response direction, contain viewing across four reference device conditions, essential text/read-time checks, the sole registration and preview/render guard, pure imports with framework resolution blocked, no installed Three stack, negative dependency/determinism fixtures and reference Git-ignore status.

Tests no longer impose a gate requiring every peripheral entity or UI detail to stay visible/readable simultaneously. They preserve essential focus, captions and semantic event order while permitting selective detail and future offscreen context.

`npm run verify:preview` completed with exit code **0**. It bundles the actual Studio entry and uses Remotion `getCompositions` to assert **exactly one** registered ID: `CalendarWorkflow-16x9`. Metadata is validated as 1920×1080 / 30 fps / 900 frames. Two bounded master stills rendered successfully with input props deliberately requesting `phone390`; the unit-tested rendering guard selects master content.

| Frame | Dimensions | Timing metadata | Measured still invocation |
| :--- | :--- | :--- | :--- |
| 480 | 1920×1080 | 30 fps / 900 frames | 4868 ms |
| 720 | 1920×1080 | 30 fps / 900 frames | 963 ms |

Results: `out/readiness/single-master/results.json`; PNGs are in the same ignored directory. These are local invocation wall times, not playback FPS, reliable performance budgets or full-video forecasts. Generated images were **not visually inspected**. Historical ignored readiness files from the prior milestone are not current deliverables or evidence. No full MP4, Shorts, or phone composition was rendered or exported by this correction.

## Readability changes and provisional numerical evidence

The two primary focus placements are enlarged to 1080px wide (from a 1000px UI design); checking text uses the shared 64px body metric. Captions increase to 70 source px and remain screen-space below the primary surface. Purposeful 24-frame focus transitions and selective context preserve cause/effect without shrinking every view to equal importance.

| Reference viewport | Complete landscape video rectangle |
| :--- | :--- |
| Desktop 1920×1080 | 1920×1080 |
| Tablet 1024×768 | 1024×576, contained |
| Landscape phone 844×390 | Approximately 693.33×390, contained |
| Portrait-held phone 390×844 | 390×219.375, contained |

These are provisional engineering viewing conditions of **one encoded master**, not distinct compositions or certified devices. At the smallest tested width, essential focus text is **14.04 displayed px**, captions **14.21875px**, and headlines **15.03125px**. Stable-hold checks use a provisional ≥14px floor; small contextual chrome is intentionally excluded. Primary surfaces remain clear of the caption region in stable placements.

Completed information has these reading windows (not merely total beat duration):

- Full question: frames 126–360, **234 frames / 7.8 seconds** before calendar focus begins.
- Calendar availability result: frames 450–690, **240 frames / 8 seconds** before answer focus begins.
- Answer: frames 714–900 after focus settles, **186 frames / 6.2 seconds**.

Tests require at least 90 frames / 3 seconds for these completed key-information windows. This is a provisional engineering floor, not proof that every viewer has sufficient reading time.

## Remaining limitations and owner decisions

Final readability and visual acceptance belong to the owner. Numeric geometry/font checks do not measure rasterized glyph shape, DOM wrapping in every frame, all transitions, physical-device perception, visual comprehension, or every browser/player layout. Viewports narrower than the 390px condition, additional player overlays, reduced playback size, accessibility needs and font substitution may require further authored emphasis or text reduction.

Peripheral chrome/context panels can remain small or be omitted; they must not carry the only essential explanation. Captions and focus shots carry key information at readable scale. There is no guarantee that every UI detail is readable at once, and no requirement to show the whole architecture continuously.

System Arial/Helvetica/sans-serif remains the current font stack. Cross-machine font/raster equivalence, memory budgets, WebGL adapters, packed external commercial extraction and licensing clearance remain unverified/deferred. No browser/AI visual QA, image inspection, contact sheets, full-video render, cloud service, paid dependency, publishing, commit or push was performed. Existing staged work was not restaged or discarded.

The approved reference remains `references/QuickFlow_V3_Visual_Proof.mp4`; its contextual UI actions, technical object, request/response flows and changing emphasis remain the direction, not a universal scene template. Reference footage is not embedded. See [reference record](../references/README.md), [ADR-011](architecture/V3_ADR_AND_TRACEABILITY.md) and [file inventory](FOUNDATION_FILES.md).
