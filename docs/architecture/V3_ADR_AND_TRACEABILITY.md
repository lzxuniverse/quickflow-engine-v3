# QuickFlow Engine V3 — Architecture Decision Records & CX Traceability Matrix

**Reference Assessment:** `V3_TECHNICAL_ASSESSMENT.md` (CX, 2026-12-26)  
**Author:** AG (Lead System Architect)

## ADR-013: observable, bounded and resumable production steps

- Owner requested repair of the shared ZIP → authored validation → Studio flow using the existing QF5 package/plan. The code now separates source selection from authored validation and runs steps in owned child workers with real deadlines, live logs, structured results and verified per-step checkpoints.
- Validation defaults to 30s, other steps to 180s. Timeout terminates the owned process tree and records worker closure, not a detached Promise race. Completed dependencies are reused only when signatures/artifact hashes match; failed stages get new immutable attempt folders. Plan-content corrections invalidate validation/downstream while retaining valid intake. Old failure history remains; recovered runs clear the active blocker.
- `PIPELINE_REPORT` / `PIPELINE_STATUS` identify the production run independently of nested test reports. `DELIVERY.json` records actual generated entry/bundle locations. No episode-specific branching is added to the shared build engine.
- Heading typography `QF5` maps to canonical `qf5` without assigning a new episode number; conflicting brief IDs remain errors. Original QF5 ZIP and authored plan stay unchanged.
- Actual pass/error/timeout/resume-to-delivery evidence and Studio availability belong in [AG handoff](../AG_HANDOFF_QF5_VALIDATION.md). This is engineering verification, not owner visual acceptance, full MP4 render or a creative playbook change.

## ADR-012: owner-authorized package build workflow

- **Decision:** Root [AGENTS.md](../../AGENTS.md) records the trigger “Build video từ gói này”. Select the exact request attachment, accept arbitrary filenames, validate ZIP contents and take the production ID only from `BRIEF.md`. A content-signed `quickflow.video.v1` document may have any filename; absent plans are authored by the agent from supplied creative documents, not demanded from the owner.
- **Isolation:** Keep original input snapshots/inventory and authored plans; generate a separate one-master consumer project and browser bundle. Current public UI/world/flow/narrative modules remain topic-independent. No submitted package scripts/hooks or old fixture fallback are executed. No cross-episode imports.
- **Recovery:** Content-address input/plan/engine versions, stream media hashes, verify artifact integrity before reuse, append an exact-input invocation receipt on every run, and preserve invalid/failed/owner-edited attempts rather than overwriting them.
- **QA:** Engine build/type/lint/tests, generated-entry typecheck, local image/audio metadata, deterministic selection/focus/timeline checks, one composition metadata and at most four still-readiness frames. Warnings and deferred visual acceptance remain explicit. No full-video render or visual review loop.
- **Scope:** This is an additional owner-authorized build workflow over Steps 1–2 modules, not authorization for WebGL, commercial extraction, paid services, publishing, commit or push. One master per isolated project uses the BRIEF ID; the calendar fixture stays a reference only. [Actual verification](../PACKAGE_BUILD_VERIFICATION.md) distinguishes synthetic pipeline testing from a real owner episode.

## CX reconciliation and CEO authorization record (2026-12-26)

This section supersedes historical statuses below. CEO approved assessment R1–R7 corrections and **Steps 1–2 only**, explicitly allowing the bounded foundation while canonical `CREATIVE_PLAYBOOK.md` reconciliation remains pending. No reconstructed playbook, production episode, full render, cloud service, commit, push or commercial release is authorized.

- SUP-001 (amended by latest CEO scope correction): **one 16:9 long-form master only**, understandable on desktop/tablet/landscape phones/portrait-held phones displaying the complete frame. Owner handles Shorts downstream; no separate Shorts production composition or layout is maintained.
- SUP-002: CEO confirms `references/QuickFlow_V3_Visual_Proof.mp4` is the approved demo saved under a shorter filename. See [reference record](../../references/README.md). No provenance decision remains open; recorded hash is evidence about this file, not a claim about an unavailable older artifact.
- SUP-003: original chat and calendar-day surfaces, one 2.5D service, request/response, focus changes; arrangement is fixture-only, not a universal scene.
- SUP-004: original recognizable or authorized interfaces suffice; proprietary platform replication is optional, not a prerequisite.
- SUP-005: deterministic state, authored precedence, package isolation, bounded checks and owner visual acceptance remain binding.
- ADR-007: npm workspaces + pinned lockfile instead of requiring pnpm; no Turbo/Changesets/CJS. TypeScript ESM/declarations preserve dependency imports for host resolution. Pure math/evaluator exports are separated from React exports. No schema runtime or provider is added without a current consumer.
- ADR-008: fixed-duration validated timeline only in this fixture. Cue-aligned audio is deferred; cue inputs reject explicitly. Cumulative time quantization, outgoing overlap subtraction, half-open frame ranges, and explicit validation replace silent monotonic clamping. No live API or audio-production dependency.
- ADR-009: foundation stage uses uniform scale/translation and SVG isometric depth. General perspective/WebGL/occlusion is deferred. Explanatory flows use the same projected anchors as UI placement. Pure authored override wins; assisted solver cannot shrink it.
- ADR-010 (amended): Phone390 is a Studio-only mode with a render/non-Studio guard, never a composition/export. Provisional floor increased to 14 display px for essential primary UI text/captions/headlines at 390px width; completed information holds ≥90 frames. Desktop/tablet/landscape-phone widths are numerical viewing conditions for the same master. Peripheral chrome need not be visible/readable simultaneously. Owner acceptance remains pending.
- ADR-011: latest CEO single-master correction supersedes all earlier separate-Shorts/two-deliverable plans. Keep generic reusable modules but remove dedicated vertical fixture code. One registration; normal master rendering even when inputs request Phone390. No current API is a promise to build/maintain downstream Shorts extraction.

| Prior finding | Reconciled specification status | Implementation evidence |
| :--- | :--- | :--- |
| Geometry, anchor spaces, camera strata | Resolved for bounded scale/translation; general 3D deferred | Essential-focus numerical checks across 900 master frames passed; [current evidence](../FOUNDATION_VERIFICATION.md) |
| Timeline/state/overlap | Resolved in bounded fixed-duration specification | Fixed-duration/state tests passed; broader cue alignment remains deferred |
| Dependency DAG/pure adapters/exports | Resolved in bounded export graph | Build/lint and bounded import checks passed; packed extraction remains deferred |
| Mobile priority/shared UI proof | Corrected: one 16:9 master; Studio-only Phone390; chat and calendar included | Sole-registration/preview-guard/viewing-condition checks passed; owner visual acceptance pending |
| Staged scope/QA ownership/naming | Resolved in specification | No owner visual acceptance claimed |
| Canonical creative authority | Pending; bounded-start authorization granted | No substitute playbook created |
| Commercial extraction/licensing/Three | Deferred Steps 3–5/release | Not verified or authorized |

The original findings below refer to the **historical initial assessment**. “Resolved” means **resolved in specification, implementation unverified**, never a passed implementation check. Current evidence belongs in [foundation verification](../FOUNDATION_VERIFICATION.md).

---

## Part 1: Architecture Decision Records (ADRs)

### ADR-001: Explicit Coordinate Spaces & Three-Stratum Compositing Policy
- **Context:** The initial proposal placed Camera at "Z4" in a paint stack and omitted coordinate spaces on `PortAnchor` and `UiFocusRegion`, risking desynchronization between DOM/SVG UI, CSS 2.5D perspective, and WebGL `<ThreeCanvas>`.
- **Decision:** Define four explicit coordinate spaces (`local`, `normalized-ui`, `world`, `composition`) and three compositing strata: Stratum A (Spatial World: 2.5D or single shared `<ThreeCanvas>`), Stratum B (Projected Readable UI & Spatial Flows via `projectWorldToComposition`), and Stratum C (Screen-Space Narrative HUD). Defer true DOM/WebGL depth-buffer interleaving and do not unify CSS 2.5D and Three.js cameras behind a naive `{ x, y, zoom }` interface.
- **Consequences:** Makes projection assumptions explicit; alignment must still be verified by geometry checks. Scene-specific 3D/DOM adapters remain deferred.

### ADR-002: Authored vs. Compiled Timeline Split & Scoped Seeds
- **Context:** `BeatSpec` mixed authored intent with compiled frame ranges, and seed derivation was unspecified.
- **Decision:** Separate authored intent from half-open compiled frames. Foundation supports fixed durations; round cumulative boundaries and subtract declared outgoing overlaps without silent clamping. Cue alignment is deferred/rejected. Derive seeds from stable identifiers if needed.
- **Consequences:** Designed for arbitrary-frame purity; tests must verify seek behavior and scoped state before claims of implementation success.

### ADR-003: Pure/Adapter Subpath Splits & Explicit Acyclic DAG
- **Context:** Layer 0–2 packages mixed pure TS contracts with React/Remotion/Three peer assumptions, and Dependency Rules §1 contradicted itself (`tokens -> core`, `stage -> motion`).
- **Decision:** Publish an explicit DAG. Split pure entries from framework adapters (`@qf/tokens/react`, `@qf/motion/remotion`, `@qf/stage/three`, `@qf/world-3d/three`, `@qf/ui-sim/remotion`). `@qf/composer` uses an injected renderer registry instead of mandatory Layer 2 imports. Start with ESM + `.d.ts`; defer CJS, Turbo, and Changesets until consumer demand is established.
- **Consequences:** Pure entries are intended to run without React/Remotion and default consumers without Three. Bounded import checks verify actual implemented exports; future Three adapters and packed extraction are deferred.

### ADR-004: Headless Action Track + Versioned Platform Presentations
- **Context:** Generic theme tokens cannot reproduce recognizable application chrome, hierarchy, and affordances.
- **Decision:** Separate headless, frame-deterministic `ActionTrack` state (with grapheme-safe typing and post-scroll/clip `UiFocusRegion` resolution) from versioned platform presentation adapters (`uiVersion`, dated provenance, fixtures, asset/license inventory) behind optional subpath exports.
- **Consequences:** Preserves neutral engine defaults while enabling recognizable platform UIs without breaking historical episode renders.

### ADR-005: Authored Mobile-First Variants & Projected Legibility
- **Context:** A raw `28px` source floor at `1920px` width shrinks to `~5.7px` on a `390px` phone, and a general constraint solver risks overriding creative direction.
- **Decision:** One 16:9 master and its portrait-phone 390px contain viewing condition. No separate Shorts output or layout. The owner extracts Shorts downstream. Author instructions take precedence; constraints report rather than silently shrink content.
- **Consequences:** Protects creative freedom while keeping smartphone readability measurable.

### ADR-006: Staged Foundation Proof Over Full Catalog Build
- **Context:** Building all 10 packages and a generalized solver before proving integration delays risk discovery.
- **Decision:** Adopt CX's 6-step staged sequence (Step 0 Approval → Step 1 Workspace/Core → Step 2 Thin Integrated Scene + Minimal Studio → Step 3 Optional 3D Proof → Step 4 Extraction Proof → Step 5 Expand by Demonstrated Need).
- **Consequences:** Stages cross-module geometry and a single authored 16:9 master first; optional Three.js and extraction evidence remain separate deferred milestones, not current guarantees.

---

## Part 2: CX Technical Assessment Traceability Matrix

| CX Finding ID / Section | Finding Summary | Resolution & Document Reference | Status |
| :--- | :--- | :--- | :--- |
| **§3.1** Geometry & Anchors | `PortAnchor` lacks space/owner; `UiFocusRegion` lacks scroll/clip rules; camera conflated with Z4; CSS/WebGL depth & camera mismatch | Defined 4 coordinate spaces, `PortAnchor` (`entityId`, `space`, `visibility`), post-scroll `UiFocusRegion`, 3-stratum compositing, typed camera adapters ([System Arch §3](./V3_SYSTEM_ARCHITECTURE.md), [Module Catalog L0–L1](./V3_MODULE_CATALOG.md), ADR-001) | **Resolved in specification — implementation unverified** |
| **§3.2** Timeline & State | `BeatSpec` mixes authored/compiled; missing rounding, overlap, `cueInstanceId`, error handling, and scoped seeds | Split `AuthoredBeat` / `CompiledBeat`, half-open `[startFrame, endFrame)`, `deriveSeed(sceneId, entityId, beatId)` ([System Arch §4](./V3_SYSTEM_ARCHITECTURE.md), ADR-002) | **Resolved in specification — implementation unverified** |
| **§3.3** Dependency Declarations | Mixed runtime/peer/dev deps; omitted `@react-three/fiber`; eager Three import risk; `tsconfig` paths misuse | Explicit DAG, pure/adapter subpath splits, `@react-three/fiber` peer in `/three`, externalized peers, ESM + `.d.ts` ([Dependency Rules §1–§3](./V3_DEPENDENCY_RULES.md), ADR-003) | **Resolved in specification — implementation unverified** |
| **§3.4** Rendering Performance | CSS/SVG not zero-cost; shared `<ThreeCanvas>` needed; no measured budgets yet; asset readiness | Shared canvas, bounded effects, precomputed tokens, `renderQuality` timing-invariance, asset-readiness gating; numeric budgets deferred to Step 2/3 local measurement ([System Arch §7](./V3_SYSTEM_ARCHITECTURE.md)) | **Accepted Trade-Off** *(Budgets deferred to Step 2/3 benchmarks)* |
| **§4** `tokens→core` / `stage→motion` contradiction | Same-layer rule contradicted explicit exceptions | Replaced with explicit acyclic DAG ([Dependency Rules §1](./V3_DEPENDENCY_RULES.md)) | **Resolved in specification — implementation unverified** |
| **§4** `ViewportContext` naming | Pure core assigned `ViewportContext` | Renamed pure types to `ExportFormat` / `ViewingProfile` / `ViewportState`; providers in adapters ([Module Catalog L0](./V3_MODULE_CATALOG.md)) | **Resolved in specification — implementation unverified** |
| **§4** UI Remotion-optionality | UI depended broadly on `stage`/`motion` | Explicit `localFrame`/`fps` props; `/remotion` & `stage` adapters optional ([Module Catalog L2](./V3_MODULE_CATALOG.md)) | **Resolved in specification — implementation unverified** |
| **§4** `tsconfig` references firewall | References alone don't block deep/forbidden imports | Combined ESLint boundaries + `"exports"` maps + negative fixtures + packed-consumer tests ([Dependency Rules §3](./V3_DEPENDENCY_RULES.md)) | **Resolved in specification — implementation unverified** |
| **§4 & §5.2** Mobile legibility & `28px` floor | Raw `28px` floor doesn't ensure phone legibility; missing authored variants & override precedence | Separated `ExportFormat`, `ViewingProfile`, `AuthoredVariant`; projected legibility metric; `layoutMode` with author precedence ([System Arch §5](./V3_SYSTEM_ARCHITECTURE.md), ADR-005) | **Resolved in specification — implementation unverified** *(Exact `minProjectedTextPx` threshold requires CEO acceptance)* |
| **§4 & §5.3** Recognizable UI | Generic chrome cannot match real apps; missing action track & version provenance | Headless `ActionTrack` + versioned platform adapters (`uiVersion`, provenance, fixtures) ([System Arch §6](./V3_SYSTEM_ARCHITECTURE.md), ADR-004) | **Resolved in specification — implementation unverified** |
| **§4 & §6** Broad build before integration | 10-package catalog built before proving integration | Adopted 6-step staged proof sequence ([Roadmap §1](./V3_IMPLEMENTATION_ROADMAP.md), ADR-006) | **Resolved in specification — implementation unverified** |
| **§4** ESM+CJS & Turbo/Changesets | Premature CJS, Turbo, Changesets | Start with ESM + `.d.ts`; defer CJS/Turbo/Changesets until needed ([Dependency Rules §2](./V3_DEPENDENCY_RULES.md), [Roadmap §1](./V3_IMPLEMENTATION_ROADMAP.md)) | **Resolved in specification — implementation unverified** |
| **§4** Episode naming & promotion | Placeholder IDs (`qf-001-example`, `qf-v3-pilot`); forced immediate promotion | Enforced CEO-assigned `qf<number>`; permitted private episode experiments until API stabilizes ([Dependency Rules §4](./V3_DEPENDENCY_RULES.md)) | **Resolved in specification — implementation unverified** |
| **§5.4** Commercial packaging & asset roots | Multi-template asset root collisions; Remotion & third-party asset rights unverified | Namespaced Studio asset prefixes vs standalone `public/`; `zod` single schema authority; licensing & rights gate added ([System Arch §8](./V3_SYSTEM_ARCHITECTURE.md)) | **Still Unresolved** *(Requires CEO legal/licensing & distribution policy approval)* |
| **§5.5** Testing scope & visual QA | Automated checks cannot prove visual comprehension; no agent visual QA loops or full MP4 renders | Scoped automation to deterministic contracts/geometry/readiness; owner retains visual judgment; no Lambda/full renders ([Roadmap §2](./V3_IMPLEMENTATION_ROADMAP.md)) | **Resolved in specification — implementation unverified** |
| **§1 & §7.1** Creative Authority | Canonical `CREATIVE_PLAYBOOK.md` unavailable in repo | Removed `QUICKFLOW_V3_CREATIVE_DOCTRINE.md` references; awaits CEO supplying latest approved `CREATIVE_PLAYBOOK.md` at repo root | **Still Unresolved / Decision Requiring CEO Approval** |
| **§7.2–§7.8** Gate & Product Decisions | Steps 1–2 authorized; numerical/visual acceptance and release decisions remain separate | CEO granted the bounded start under supplements; [current scope](./V3_IMPLEMENTATION_ROADMAP.md) | **Steps 1–2 authorized; owner acceptance/release decisions pending** |
