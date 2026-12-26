# QuickFlow Engine V3 — Module Catalog & Interfaces (Revised)

This catalog defines the V3 package architecture, explicit entry-point splits (`pure` vs `react`/`remotion`/`three`), and TypeScript interface contracts.

## Implemented package-build consumer

`scripts/video/*` handles exact-input ZIP intake, BRIEF identity, content-signature plan selection, assets, isolated project generation and bounded engineering QA. `apps/studio/production/plan.ts` holds the serializable `quickflow.video.v1` consumer contract; `PackageVideo.tsx` composes public engine modules without importing calendar fixture content. `@qf/ui-sim/react` also provides a generic original `ContentSurface` over shared panel foundations, not a hardcoded chat metaphor. Uploaded local images/audio are explicit plan assets. Episode content stays in generated projects under ignored `out/builds/<brief-id>/...`, outside `packages/*`.

This is repository-connected delivery and a browser bundle, **not** verified standalone commercial package extraction. Current kinds/limits and agent authoring responsibilities are documented in [package workflow](../PACKAGE_BUILD_WORKFLOW.md). Unsupported creative requirements must be implemented explicitly or reported accurately; there is no silent calendar fallback.

> [!NOTE]
> **Staged Scope:** Packages marked **Foundation Proof** are built first in Phases 1–3. Packages marked **Deferred Expansion** are specified here for architectural alignment but will only be implemented after the foundation proof passes CX & CEO review.

---

## Layer 0: Pure Foundation (Zero React / Remotion / DOM)

### 1. `@qf/core` *(Foundation Proof)*
- **Responsibility:** Pure TypeScript domain contracts, coordinate/anchor types, timeline compilation types, scoped PRNG (`deriveSeed`), and `zod` schema helpers.
- **Dependencies:** No runtime dependency needed for implemented contracts. Schema runtime deferred until a template/input-schema consumer exists. **Zero** React, Remotion, or DOM imports.
- **Exports:** `.` (pure ESM + `.d.ts`).

```ts
export type CoordinateSpace = 'local' | 'normalized-ui' | 'world' | 'composition';

export type AnchorVisibility = 'visible' | 'occluded' | 'clipped';

export interface PortAnchor {
  entityId: string;
  anchorId: string;
  space: CoordinateSpace;
  position: { x: number; y: number; z?: number };
  visibility: AnchorVisibility;
}

export interface ExportFormat {
  id: 'landscape-16x9'; // Sole production output; device profiles are viewing checks only.
  width: number;
  height: number;
}

export interface ViewingProfile {
  id: 'smartphone-portrait' | 'smartphone-landscape' | 'tablet' | 'desktop';
  referenceDisplayWidthPx: number;
  minProjectedTextPx: number;
}

export interface SafeZonePreset {
  id: string;
  version: string;
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface AuthoredBeat {
  id: string;
  label: string;
  durationSec?: number;
  cueId?: string;
  cueInstanceId?: string;
  transitionOverlapSec?: number;
}

export interface CompiledBeat {
  id: string;
  label: string;
  startFrame: number;
  endFrame: number; // Exclusive [startFrame, endFrame)
  overlapInFrames: number;
  overlapOutFrames: number;
}
```

### 2. `@qf/tokens` *(Foundation Proof)*
- **Responsibility:** Pure `BrandTheme` contracts, neutral default theme, typography/spacing scales, and versioned `SafeZonePreset` definitions.
- **Subpath Split:**
  - `@qf/tokens` (default): Pure TS contracts & presets (zero React).
  - `@qf/tokens/react`: Optional `<ThemeProvider>` and `useBrandTheme()` (`react` optional peer).

---

## Layer 1: Motion & Spatial Stage

### 3. `@qf/motion` *(Foundation Proof)*
- **Responsibility:** Pure frame-in/frame-out deterministic math (spring curves, easing, grapheme-aware typing progress, keyframe interpolation).
- **Subpath Split:**
  - `@qf/motion` (default): Pure TS math depending only on `@qf/core`.
  - `@qf/motion/remotion`: Optional Remotion hook wrappers (`remotion` peer).

### 4. `@qf/stage` *(Foundation Proof: 2.5D; Step 3: `/three`)*
- **Responsibility:** Spatial stage container, world-to-composition projection (`projectWorldToComposition`), 2.5D CSS perspective rig, safe-zone overlay, and optional WebGL bridge.
- **Subpath Split:**
  - `@qf/stage` (default): 2.5D stage, `<WorldStage25D>`, `<Stage25DCamera>`, `<SafeZoneGuide>`. Peers: `react`, `remotion`.
  - `@qf/stage/three`: Optional `<SharedThreeStage>` and `ThreeCameraBridge`. Peers: `three`, `@react-three/fiber`, `@remotion/three`, `react`, `remotion`. **Never** imported by `@qf/stage` default entry.

---

## Layer 2: Independent Visual Modules

Layer 2 modules take explicit `localFrame`, `fps`, and `ViewportState` / `BrandTheme` props. They **do not** import sibling Layer 2 modules, and Remotion wrappers live in optional `/remotion` subpaths.

### 5. `@qf/ui-sim` *(Foundation Proof: shared UI foundations, chat and calendar-day presentations)*
- **Responsibility:** Frame-deterministic, headless `ActionTrack` evaluation (typing with grapheme segmentation, selection, scroll, cursor/click, loading, navigation, error/recovery) + semantic `UiFocusRegion` resolution **after** scroll & clip.
- **Subpath Split:**
  - `@qf/ui-sim`: Pure headless action evaluator and focus bounds (zero React); `@qf/ui-sim/react`: shared panel, original chat and calendar-day surfaces. React is an optional peer required only by the React entry.
  - `@qf/ui-sim/adapters/<platform>`: Versioned, recognizable platform presentation adapters (pinned `uiVersion`, provenance metadata, fixtures, asset/license manifest).
  - `@qf/ui-sim/remotion`: Optional Remotion sequence/frame-binding wrappers.
- **Deferred Expansion:** Broad chat features, proprietary platform adapters, code editors, terminals, browsers, and mobile-device simulations. The minimal chat and calendar-day surfaces are in scope now; a scheduling SDK is not.

### 6. `@qf/world-3d` *(Foundation Proof: 1 2.5D Object; Step 3: 1 3D Object)*
- **Responsibility:** Spatial world objects (services, containers, devices, isometric platforms) exposing typed `PortAnchor` coordinates in `local` or `world` space.
- **Subpath Split:**
  - `@qf/world-3d`: 2.5D SVG/CSS objects (default, zero Three.js). Peer: `react`.
  - `@qf/world-3d/three`: Optional Three.js 3D objects. Peers: `three`, `@react-three/fiber`.

### 7. `@qf/flows` *(Foundation Proof: 1 Flow / Connection Module)*
- **Responsibility:** Animated data conduits, packet streams, and contextual callouts consuming generic `PortAnchor` / `Point2D` inputs from `@qf/core` (zero imports from `@qf/world-3d` or `@qf/ui-sim`).
- **Distinction:** Supports `visibilityMode: 'spatial' | 'explanatory-overlay'` so spatial conduits respect occlusion metadata while explanatory callouts remain readable.

### 8. `@qf/narrative` *(Foundation Proof: Screen-Space Captions & Headlines)*
- **Responsibility:** Screen-space (`composition` space) captions (`<SubtitleTrack>`), kinetic headlines, chapter cards, and audio cue triggers anchored outside platform safe zones.

### 9. `@qf/telemetry` *(Deferred Expansion)*
- **Responsibility:** Compact metrics, latency charts, trace waterfalls, and log streams. Deferred until post-foundation expansion; compact metric badges needed for the foundation proof may live as a minimal primitive or wait for Step 5.

---

## Layer 3: Orchestration & Studio

### 10. `@qf/composer` *(Foundation Proof: Thin Orchestrator)*
- **Responsibility:**
  - `compileSceneTimeline(beats, { fps, alignmentManifest?, alignmentMode })`
  - Authored shot/variant selector (`layoutMode: 'authored' | 'assisted' | 'automatic'`) with constraint-violation reporting (never silently shrinking author-locked UI).
  - Injected renderer registry so `@qf/composer` does **not** mandatorily bundle every Layer 2 module.

### 11. `apps/studio` *(Foundation Proof: Minimal Studio Host)*
- **Responsibility:** Minimal Remotion Studio host. `CalendarWorkflow-16x9` is the only registered composition (1920×1080, 30 fps, 900 frames). `previewMode: "phone390"` activates a Studio-only development wrapper, disabled during rendering/outside Studio. No second delivery composition or dedicated vertical shot plan is maintained. Owner handles Shorts downstream. No automatic crop. Multi-template asset mounting remains a future capability.

## Bounded implementation contract decisions (Steps 1–2)

- `core`: composition-pixel `Point2D`, `Rect`, `EntityTransform`, `PortAnchor`, normalized `UiFocusRegion`, `ViewportState`, `AuthoredBeat`/`CompiledBeat`, generic `ActionTrack`, `AuthoredVariant`/shot keys. `ViewportState` separates export size, display rectangle, and composition-pixel safe insets. Foundation uses fixed-duration beats only; cue-based alignment is deferred and rejected rather than silently guessed. `durationSec` must be positive and `cueId` absent; both/neither invalid. These constraints narrow the broader proposed contract intentionally.
- `motion`: pure bounded progress/easing/rectangle interpolation; no framework adapter is implemented unless needed. `tokens`: pure neutral theme and typography, no unused provider.
- `stage`: default entry is pure contain/geometry/projection; `/react` hosts shared scene placement and stage. Local design-pixel bounds map by uniform scale + translation; clipping is intersected in local pixels then normalized. General perspective and Three entries are **not implemented**.
- `ui-sim`: immutable initial state + ordered generic typing/set action track evaluated from scratch at arbitrary frame; actions carry common semantic event IDs and half-open ranges. Supported fixture operations are typing, submit/click, checking, calendar highlight, response reveal. React renderers consume the resulting state, never replay effects.
- `composer`: fixed-duration compiler; authored shot rectangles/focus target, deterministic transition progress, typed injected renderer registry. Explicit authored overrides replace assisted choices; no automatic solver.
- `flows`: pure polyline geometry in default entry; `/react` draws reusable packets, directional arrows and explanatory conduits from generic points. `world-3d` and `narrative`: React renderers using explicit frame/state props. No sibling visual imports.
- Runtime contracts are defined by exported TypeScript types and validated timeline inputs; install a schema library only when needed by an implemented public-input boundary. Commercial template schema generation is deferred Step 4.
- All fixture content, schedule rows, semantic IDs, event times and shot plans live in `apps/studio/fixtures/calendar-workflow`. Reusable packages contain no calendar-story strings or production branding.
