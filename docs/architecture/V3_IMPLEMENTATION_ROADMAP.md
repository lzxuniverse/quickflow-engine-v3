# QuickFlow Engine V3 — Implementation Roadmap & QA Scope (Revised)

**Execution Rule:** CEO has approved technical direction subject to assessment R1–R7 and authorized **Steps 1–2 only**, including dependency installation and bounded engineering checks. Canonical playbook reconciliation remains pending under an explicit bounded-start authorization. Steps 3–5, full MP4 renders, cloud services, commercial publishing, commit and push are not authorized.

**Subsequent owner authorization:** Implement the shared package intake/build workflow and root `AGENTS.md`. This adds exact-attachment content-based intake, BRIEF episode identity, agent-authored normalized plans when needed, isolated projects, local asset/audio checks and bounded engineering QA using current modules. It does not authorize full MP4 renders, Shorts, cloud/publishing, WebGL expansion or commercial extraction. Ordinary implementation/repair within this workflow needs no further broad approval. See [workflow](../PACKAGE_BUILD_WORKFLOW.md) and [verification](../PACKAGE_BUILD_VERIFICATION.md).

---

## 1. Staged Implementation Sequence

### Step 0: Approval Baseline *(Current Gate)*
- **Scope:** Reconcile all five documents with assessment R1–R7, record the approved reference at `references/QuickFlow_V3_Visual_Proof.mp4`, and retain missing canonical playbook status without reconstructing it.
- **Exit Evidence:** CEO's explicit Steps 1–2 authorization and creative supplements recorded. Creative compliance remains pending; do not request renewed broad architecture approval to begin this scope.

### Step 1: Workspace & Pure Contracts
- **Scope:** Pin tested Node/package-manager/Remotion toolchain; configure workspace & lockfile, strict TypeScript, ESLint boundary/determinism rules, ESM + `.d.ts` exports, and test runner. *(Turbo and Changesets are deferred until workspace scale justifies them; CJS is deferred until an explicit consumer requires it.)*
- **Deliverables:** `@qf/core` (pure contracts, `CompiledBeat`, `PortAnchor`, `deriveSeed`) and `@qf/tokens` (pure `BrandTheme` + `/react` provider).
- **Exit Evidence (AG Review):** Build/type/lint pass; negative boundary fixture fails lint as expected; pure `@qf/core` consumer runs without React or Remotion.

### Step 2: Thin Integrated Foundation Proof
- **Scope:** Bring integration and a minimal Studio host forward to prove end-to-end storytelling before expanding breadth:
  - Minimal `apps/studio` host with one 1920×1080 production composition, `CalendarWorkflow-16x9`, at 30 fps / 900 frames. Phone390 is a guarded Studio-only development/check mode, not an output. Shorts extraction is the owner’s downstream YouTube workflow; separate vertical implementation is removed.
  - `@qf/motion` (pure + `/remotion`), `@qf/stage` (2.5D stage + `projectWorldToComposition`), `@qf/composer` (timeline compiler + authored shot selector).
  - **Shared UI foundations with original chat and calendar-day surfaces**, one SVG-isometric 2.5D service object, reusable directional request/response flows, and screen-space narrative text. No proprietary replica or platform SDK is required.
- **Concrete fixture:** Reproduce the approved 30-second calendar workflow: type/submit Friday 2 PM question → checking → request chat/service/calendar → highlight the free slot → response calendar/service/chat → reveal answer. Story and authored aspect-specific shot data live outside packages. Use a single authored shot plan with purposeful focus, selective detail and sufficient reading time. Keep original shared components and deterministic state; do not force every object/UI detail into simultaneous visibility. This is an engine fixture with no production ID.
- **Exit Evidence:** Actual build/type/lint, state/reverse-seek, event/direction and geometry check results recorded separately from specification claims; essential-focus/caption bounds and provisional ≥14 display-pixel checks at 390px portrait-phone contain, plus 844×390 landscape-phone, 1024×768 tablet and 1920×1080 desktop viewport viewing conditions of the same master. Completed key-information holds at least 90 frames. Assert exactly one composition and that Phone390 cannot enter rendering/non-Studio outputs. Working Studio master and optional development-mode preview; owner retains final visual/readability acceptance. No broad reapproval before starting this authorized scope.

### Step 3: Optional 3D Boundary Proof
- **Scope:** One bounded `@remotion/three` scene (`@qf/stage/three` + `@qf/world-3d/three`) driven by the same `CompiledTimeline` and explicit projected `PortAnchor`s, with 2.5D fallback reporting.
- **Exit Evidence (AG Review):** Documented local renderer compatibility, asset-readiness gating, selected-frame resource/timing measurements on the local environment, and verified non-3D install isolation (importing `@qf/stage` / `@qf/world-3d` without `three` installed).

### Step 4: Commercial Extraction Proof
- **Scope:** Pack one implemented visual module (`@qf/ui-sim`) via `npm/pnpm pack` and extract one standalone neutral template (`templates/<name>`) with its own entry point, `zod` `inputProps`, lockfile, and `public/` asset root into clean external consumers.
- **Exit Evidence (AG Review):** Zero hidden workspace/private imports; declarations, peers, exports, and template assets resolve cleanly outside the monorepo.

### Step 5: Expand by Demonstrated Need
- **Scope:** Additional platform UI presentations, `@qf/telemetry`, more 2.5D/3D objects, transitions, and assisted layout strategies—only after Steps 1–4 are proven.

---

## 2. Testing, Rendering & QA Boundaries

### 2.1 Automated Engineering Checks (Deterministic)
| Check Category | What Is Verified |
| :--- | :--- |
| **Timeline & State Contracts** | `compileSceneTimeline` rounding, half-open `[startFrame, endFrame)`, missing alignment errors, arbitrary-frame/reverse-seek `ActionTrack` evaluation, `deriveSeed` stability. |
| **Geometry & Constraints** | `PortAnchor` visibility (`visible`/`occluded`/`clipped`), `UiFocusRegion` bounds after scroll/clip, authored override precedence, constraint-violation reporting. |
| **Dependency & Packaging** | ESLint boundary rules, negative import fixtures, non-3D isolation (no `three` installed), clean packed-consumer smoke tests. |
| **Render Readiness** | Asset/font readiness before frame capture; bounded representative still-frame renders (`renderStill`) verifying zero layout overflow metadata. |

### 2.2 Explicit QA & Rendering Ownership Limits
- **Owner Retains Visual Judgment:** Automated checks verify deterministic state, geometry, and render readiness—they do **not** claim to prove visual comprehension or overall aesthetic quality.
- **No Agent Visual QA Loops:** Automated visual harnesses must not become an autonomous agent-driven scene-by-scene visual review loop.
- **No Full MP4 Renders or Cloud Services in Agent Tasks:** Full-video MP4 renders remain owner-triggered. Remotion Lambda / cloud rendering services are out of scope and unauthorized.
