# QuickFlow Engine V3 — System Architecture (Revised)

**Status:** CEO-approved bounded foundation, Steps 1–2 only; canonical creative reconciliation pending.  
**Author:** AG (Lead System Architect)  
**Reviewer:** CX (Primary Implementation Engineer)  
**Repository:** `quickflow-engine-v3`  

## Current extension: package-driven build workflow

The owner has now authorized a shared package intake/build/engineering-QA workflow in addition to the foundation fixture. [Root AGENTS.md](../../AGENTS.md) governs “Build video từ gói này”: use the exact selected attachment regardless of filename; identify its contents and episode ID from `BRIEF.md`; autonomously normalize supplied creative material and deliver an isolated render-ready project. See [workflow contract](../PACKAGE_BUILD_WORKFLOW.md) and [actual evidence](../PACKAGE_BUILD_VERIFICATION.md).

The single-master rule applies **per isolated project**. `CalendarWorkflow-16x9` remains the foundation reference, not a mandatory production identity or scene. Each package project registers exactly one 1920×1080 / 30 fps master using the brief's episode ID and its authored duration. No root registration is added for every episode, no Shorts, and no full-video render is executed by the agent. Owner visual acceptance, optional 3D and commercial extraction remain separate/deferred.

---

## 1. Repository Audit & Creative Authority

An audit of `e:\Media\quickflow-engine-v3` confirms:
- **Baseline State:** Initial commit (`1109559`) with `.gitignore` and `README.md` only; zero production source code, package manifests, or lockfiles.
- **Observed Local Environment (untested matrix):** Node `v26.5.0`, npm `11.17.0`, FFmpeg on `PATH`, no `pnpm` on `PATH`.
- **Creative Authority (`CREATIVE_PLAYBOOK.md`):** The latest approved `CREATIVE_PLAYBOOK.md` is the **single source of truth** and must be copied unchanged into the repository root once supplied by the CEO. No V3-specific doctrine file (`QUICKFLOW_V3_CREATIVE_DOCTRINE.md`) will be created.

### Binding Creative Principles (Confirmed by CEO)
> **Turn architecture and workflows into a visual world.**

1. **World-First, Not Diagram-First:** Diagrams are one contextual explanation mode, never a mandatory scene skeleton. Scenes must depict meaningful state and cause/effect inside a visual world.
2. **Mobile-First Visual Clarity (Highest Priority):** **16:9 is the primary long-form delivery**, including the complete landscape video displayed within a portrait-held phone. This is the **only production composition**. It must explain essential content on desktop, tablet, landscape phones and portrait-held phones displaying the complete landscape frame. Shorts extraction is handled downstream by the owner’s YouTube workflow; no separate Shorts composition is built, maintained or exported.
3. **Recognizable Embedded Interfaces:** Realistic application UIs must be contextually embedded—never defaulting to a persistent full-screen chat window or IDE.
4. **Domain-Driven Storytelling:** Combine UI simulations, diagrams, 2.5D/3D objects, flows, effects, and narrative per topic without letting any single visual technique dominate every video.

---

## 2. Layered Architecture (Revised)

```mermaid
flowchart TB
    subgraph L4["Layer 4: Isolated Consumers"]
        EP["episodes/qf&lt;number&gt;\n(LZX – QUICKFLOW Productions)"]
        TPL["templates/*\n(Standalone Commercial Templates)"]
        DIST["External Consumers\n(Packed / Published @qf/* Modules)"]
    end

    subgraph L3["Layer 3: Orchestration & Studio"]
        COMP["@qf/composer\nTimeline Compiler · Shot/Layout Variants · Injected Renderer Registry"]
        STUDIO["apps/studio\nMinimal Remotion Studio Host (Dev/Preview Only)"]
    end

    subgraph L2["Layer 2: Independent Visual Modules (Base + Optional Adapters)"]
        UISIM["@qf/ui-sim\nHeadless Action Track + Versioned Platform Presentations"]
        W3D["@qf/world-3d\n2.5D Objects (Default) + Optional 3D Subpath"]
        FLOW["@qf/flows\nContextual Flows & Callouts (Generic Anchor Inputs)"]
        TEL["@qf/telemetry\nCompact Metrics & Observability (Deferred Expansion)"]
        NAR["@qf/narrative\nScreen-Space Captions, Headlines & Audio Cues"]
    end

    subgraph L1["Layer 1: Motion & Spatial Stage"]
        STG["@qf/stage\n2.5D Stage & Projection · Optional /three Bridge · Safe Zones"]
        MOT["@qf/motion\nPure Frame Math (Default) + /remotion Adapter"]
    end

    subgraph L0["Layer 0: Pure Foundation"]
        TOK["@qf/tokens\nPure Theme & Scale Contracts (Default) + /react Provider"]
        CORE["@qf/core\nPure TS Contracts, Timeline Types, Seeds, Zod Schemas"]
    end

    EP --> COMP & L2 & L1 & L0
    TPL --> COMP & L2 & L1 & L0
    DIST -.-> L2 & L1 & L0
    STUDIO --> EP & TPL

    COMP --> STG & MOT & CORE & TOK
    COMP -.->|"Injected Registry"| L2

    STG --> MOT & TOK & CORE
    MOT --> CORE

    UISIM & W3D & FLOW & TEL & NAR --> MOT & TOK & CORE
    UISIM & W3D & FLOW & TEL & NAR -.->|"Optional Stage Adapter"| STG
```

---

## 3. Shared Geometry, Camera & Compositing Model

To eliminate desynchronization between DOM/SVG UI, CSS 2.5D perspective, and optional WebGL (`@remotion/three`), V3 enforces explicit coordinate spaces and a strict compositing policy.

### 3.1 Coordinate Spaces
| Space | Definition | Owner |
| :--- | :--- | :--- |
| **`local`** | Coordinates relative to an entity's own origin (e.g., a 2.5D server node's top-left or 3D mesh origin). | `@qf/world-3d`, `@qf/ui-sim` |
| **`normalized-ui`** | `0..1` bounds within a UI simulator's viewport, computed **after** scroll offset and clipping at `localFrame`. | `@qf/ui-sim` |
| **`world`** | Shared stage space (`x, y, z`) where entities are positioned by `@qf/composer` / authored shot plans. | `@qf/stage`, `@qf/composer` |
| **`composition`** | Final `width × height` pixel space of the exported Remotion frame. | `@qf/stage` (`projectWorldToComposition`) |

### 3.2 Compositing Policy (Not a "Z4 Camera Layer")
A camera is a **scene-level projection/transform**, not a layer in a paint stack. V3 defines three explicit rendering strata:
1. **Stratum A — Spatial World:** Either a 2.5D CSS/SVG stage **or** a single shared `@remotion/three` `<ThreeCanvas>` (with 2.5D fallback if WebGL is unavailable).
2. **Stratum B — Projected Readable UI & Spatial Flows:** Crisp DOM/SVG UI simulators and flow conduits positioned via `projectWorldToComposition()` from Stratum A/World coordinates. Spatial connections distinguish between `occluded` (behind geometry) and `explanatory-overlay` (intentionally stays visible).
3. **Stratum C — Screen-Space Narrative HUD:** Captions, chapter titles, and safe-zone-anchored callouts rendered directly in `composition` space, unaffected by 3D/2.5D perspective distortion.

> [!IMPORTANT]
> CSS/DOM surfaces placed above `<ThreeCanvas>` do not share the WebGL depth buffer. True DOM/WebGL depth interleaving is **out of scope** for the foundation; if a future approved scene requires it, it will be built as an explicit scene-level adapter. Similarly, 2.5D CSS cameras and Three.js cameras are **not** interchangeable via a naive `{ x, y, zoom }` interface—each stage adapter exposes its own typed camera rig driven by the same compiled timeline.

---

## 4. Deterministic Timeline & State Evaluation

V3 separates **Authored Intent** from **Compiled Frame Execution**:

1. **Authored Timeline (`AuthoredBeat[]`):** Defined in seconds or narration cue anchors (`cueId`, `durationSec`, `transitionOverlapSec`, `shotVariant`). Independent of FPS.
2. **Compiled Timeline (`CompiledTimeline`):** Produced by `compileSceneTimeline(beats, { fps, alignmentManifest? })`:
   - `fps` is owned by the composition config.
   - Frame boundaries use **half-open intervals** `[startFrame, endFrame)`. Round cumulative second boundaries with `Math.round(seconds * fps)`. Next start = previous end in seconds minus the previous beat's declared outgoing overlap. Intended overlaps may render both beats. Reject zero/negative durations, subframe collapsed beats, impossible overlaps, and conflicting/missing cue anchors; never silently clamp away author timing. Composition duration is the final exclusive end, not a sum of overlapping durations.
   - Repeated narration cues are disambiguated by `cueInstanceId`.
   - Missing or malformed `alignmentManifest` throws an explicit, contextual compilation error (or falls back only when explicitly configured with `alignmentMode: 'fixed-duration'`).
3. **Arbitrary-Frame Purity:** Every UI `ActionTrack`, flow packet, camera rig, and audio cue evaluates purely from `(globalFrame, beatLocalFrame, fps, seed)`. Reverse seeks in Remotion Studio and parallel frame rendering produce identical state without replaying React state.
4. **Scoped Deterministic Seeds:** `deriveSeed(sceneId, entityId, beatId)` ensures adding or reordering one entity never changes the pseudo-random behavior of unrelated entities.

---

## 5. Mobile-First Composition Strategy

Export dimensions, viewing conditions, and authored variants are **separate concepts**:

1. **Export Format (`ExportFormat`):** **16:9 (`1920×1080`) only**, 30 fps / 900 frames for the fixture. `CalendarWorkflow-16x9` is the sole foundation registration; each isolated package project instead has one registration with its BRIEF ID and authored duration. Device viewing conditions do not create additional outputs.
2. **Reference Viewing Profile (`ViewingProfile`):** Defines the target physical display context (e.g., `smartphone-portrait` at `390px` CSS reference width, `smartphone-landscape`, `desktop`).
3. **Minimum Projected Legibility:** Instead of a raw source-pixel floor (e.g., 28px at 1920px width shrinks to ~5.7px on a 390px phone), legibility is evaluated on the **projected bounding box at the reference display width**.
4. **Authored Variants & `layoutMode`:**
   - `layoutMode: 'authored' | 'assisted' | 'automatic'` (defaulting to `'authored'` / `'assisted'` in the foundation).
   - The single 16:9 shot plan directs attention through overview → contextual action → detail → consequence. Enlarge essential regions and reserve reading time rather than forcing every object or UI detail to remain visible/readable simultaneously. No per-device reflow occurs after encoding.
   - Author instructions always take precedence; if a constraint cannot be met, the layout helper reports an explicit warning rather than silently shrinking key UI text.
5. **Configurable Safe Zones:** Master-video safe zones (standard 16:9, configurable player/viewing clearances) are **versioned, configurable presets** in `@qf/tokens`, never hardcoded permanent constants.

---

## 6. Recognizable Application UI Simulation (`@qf/ui-sim`)

- **Headless Action Track + Versioned Platform Presentations:** Behavior (typing with intentional Unicode/grapheme slicing, selection, cursor/click, scroll, loading, navigation, error/recovery, arbitrary-frame seeking) is separated from platform-specific visual chrome.
- **Versioned Presentation Adapters:** Each recognizable platform UI (e.g., a specific chat client, terminal, or API client) carries a `uiVersion`, dated reference provenance, test fixtures, asset/license inventory, and changelog, housed behind optional subpath exports so neutral consumers do not bundle third-party brand chrome.
- **Semantic Focus Targets:** Targets (e.g., `{ type: 'json-path', path: '$.data.token' }` or `{ type: 'line-range', lines: [12, 16] }`) resolve to `UiFocusRegion` bounds **after** scroll and clip evaluation at `localFrame`.

### Approved bounded fixture and creative supplements

CEO authorized Steps 1–2 under assessment R1–R7 and SUP-001–005 while `CREATIVE_PLAYBOOK.md` remains unavailable. No replacement playbook is created. The CEO confirmed `references/QuickFlow_V3_Visual_Proof.mp4` is the approved demo previously discussed as `QuickFlow_V3_Visual_Proof_30s.mp4`; see [reference provenance](../../references/README.md). Original recognizable chat and calendar-day surfaces over shared UI foundations are sufficient; proprietary replicas, named-platform adapters, live API integration, and audio generation are not prerequisites.

The chat → service → calendar → service → chat workflow is development fixture data, not a universal engine scene or production episode. Its single authored master shot plan and actions live under `apps/studio/fixtures/calendar-workflow`, never reusable packages. No production ID is assigned.

Phone390 is a **Studio-only development mode**, not a composition/deliverable. `previewMode: "phone390"` contains the entire master at **390×219.375 canvas display pixels**; normal mode is `"master"`. The wrapper is disabled whenever rendering or outside Studio. It does not crop/reflow the master; Studio canvas zoom can additionally change apparent display size. Provisional numerical checks target at least **14 display px** for essential primary UI text/caption/headline in stable holds at 390px; the same master is checked within desktop 1920×1080, tablet 1024×768 and landscape-phone 844×390 viewports (the latter contains the video at approximately 693.33×390px). Key completed information has at least 90 frames of stable reading time. These are engineering conditions, not device certification. Owner retains final readability/visual acceptance. Peripheral chrome may be smaller or omitted; no all-detail visibility gate is imposed.

Foundation geometry is explicit uniform 2D scale/translation over composition-pixel authored placement, with SVG isometric world objects. Normalized local focus bounds map through the same entity transform used by the renderer. Flow paths are authored explanatory overlays; endpoint visibility does not establish path occlusion. General perspective, true spatial occlusion, WebGL and depth interleaving remain deferred Step 3+ work.

---

## 7. Rendering Performance & Asset Readiness

- **Shared Canvas & Bounded Effects:** When WebGL is used, prefer a single shared `<ThreeCanvas>` for objects in the same world. Bound DOM node count, blur surface area, shadow maps, and active postprocessing. Precompute syntax highlighting tokens and static SVG paths outside per-frame render.
- **Quality Profiles:** `renderQuality: 'preview' | 'final'` may adjust sampling/DPR/effects, but **must never alter timing, layout, or shot semantics**.
- **Asset Readiness:** Fonts, images, and media must be locked and awaited (`delayRender` / font readiness) before frame capture. External acquisition and episode prep happen strictly outside render-time components.
- **Performance Budgets:** No numeric frame-time or memory guarantees are claimed prior to measurement; CX will benchmark representative frames on the local environment during Phase 2/3.

---

## 8. Commercial Isolation & Licensing

- **Single Schema Authority:** `zod` is the single schema authority for template `inputProps` and composition metadata.
- **Asset Resolution:** `apps/studio` mounts per-template/per-episode asset roots under namespaced prefixes (avoiding root `public/` collisions), while extracted standalone templates resolve relative to their own `public/` root.
- **Licensing & Rights Gate:** Before any commercial release, Remotion licensing eligibility/terms for the exact dependency graph and third-party rights for fonts, icons, logos, models, and UI references must be verified. **No commercial licensing or purchasing commitments are authorized by this architecture.**
