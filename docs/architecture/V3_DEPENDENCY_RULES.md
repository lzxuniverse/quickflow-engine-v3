# QuickFlow Engine V3 — Dependency Rules & Isolation Boundaries (Revised)

All workspaces in `quickflow-engine-v3` must obey a **strict, acyclic directed dependency graph (DAG)** enforced by lint rules, package export maps, negative import fixtures, and clean packed-consumer tests.

**Package workflow extension:** Owner-authorized package builds are isolated consumers of `apps/studio/production/PackageVideo.tsx` and public package exports. Their content/assets/plans stay outside reusable packages, under ignored `out/builds/<BRIEF-id>/<key>/attempt-N/`. Intake/build tooling lives in `scripts/video`, never imported by production visual modules. Package scripts/hooks are not automatically executed. Each generated entry registers one master with its BRIEF ID; the fixture's `CalendarWorkflow-16x9` identity is not imposed on production episodes. The script-generated browser bundle does not establish commercial extraction proof.

**Steps 1–2 implementation policy:** npm workspaces and a pinned npm lockfile are selected because npm is available locally; pnpm is not required. Current enforcement is graph-aware ESLint plus strict exports, project references, and negative lint/import fixtures. Clean packed-consumer tests remain **deferred Step 4**, not claimed as completed.

Every production package is forbidden from importing `apps/*`, `qa/*`, `scripts/*`, `tests/*`, `episodes/*`, or `templates/*` by either package name or relative path. Visual siblings cannot import each other. Composer cannot statically import visual packages; the fixture supplies renderer callbacks.

### Foundation export edges (authoritative for implemented scope)

| Entry | Internal imports | Host imports |
| :--- | :--- | :--- |
| core | none | none |
| tokens | core if needed | none |
| motion | core types | none |
| stage | core types, motion if needed | none |
| stage/react | own geometry, tokens | React / JSX runtime |
| ui-sim | core, motion | none |
| ui-sim/react | own evaluator/types, tokens | React / JSX runtime |
| flows | core, motion | none |
| flows/react | own geometry, tokens | React / JSX runtime |
| world-3d | core types, tokens, motion | React / JSX runtime |
| narrative | core types, tokens, motion | React / JSX runtime |
| composer | core, motion, stage geometry | none |
| Studio fixture | public engine exports | React, Remotion |

Future `tokens/react`, `motion/remotion`, visual `/remotion` and `/three`, and `stage/three` entries may add explicit host peers only in their own export graph. They are not built in Steps 1–2. Host React, JSX runtime, Remotion and the entire future Three stack must remain external to distributed builds; optional package peers do not excuse eager imports. Foundation installs no `three`, `@react-three/fiber`, or `@remotion/three`; bounded import checks verify current non-3D defaults only, not Step 3 adapter behavior.

**Single-master policy:** each isolated project has exactly one production registration. The foundation reference uses `CalendarWorkflow-16x9`; a package build uses its BRIEF episode ID. No Shorts/vertical layout or delivery code is maintained. Phone390 lives in Studio-only preview code outside reusable packages; the rendering guard always selects the normal master for exports. Tests must assert this guard and the sole registration per project. Shared components and generic composition contracts remain reusable across topics/domains.

The fixture is a development-only consumer at `apps/studio/fixtures/calendar-workflow`, not an episode. Original interfaces/authorized assets are sufficient. No production `qf` identifier is assigned.

---

## 1. Explicit Acyclic Dependency Graph (DAG)

Instead of a vague "no same-layer imports" rule with unstated exceptions, V3 defines the **exact permitted dependency edges**:

| Package / Workspace | Permitted Internal Dependencies | Permitted Peer Dependencies | Forbidden Imports |
| :--- | :--- | :--- | :--- |
| **`@qf/core`** | *(none)* | *(none)* | `react`, `remotion`, DOM, all other `@qf/*`, `templates/*`, `episodes/*` |
| **`@qf/tokens`** (default) | `@qf/core` | *(none)* | `react` (allowed only in `@qf/tokens/react`), `remotion`, Layer 1–4 |
| **`@qf/motion`** (default) | `@qf/core` | *(none)* | `react`, `remotion` (allowed only in `@qf/motion/remotion`), Layer 2–4 |
| **`@qf/stage`** (default) | `@qf/core`, `@qf/tokens`, `@qf/motion` | `react`, `remotion` | `three`, `@remotion/three` (allowed only in `@qf/stage/three`), Layer 2–4 |
| **`@qf/ui-sim`, `@qf/world-3d`, `@qf/flows`, `@qf/narrative`, `@qf/telemetry`** | `@qf/core`, `@qf/tokens`, `@qf/motion` *(optional `@qf/stage` adapter)* | `react` *(optional `remotion` in `/remotion`, optional `three`/`@react-three/fiber` in `/three`)* | **Sibling Layer 2 modules**, `@qf/composer`, `templates/*`, `episodes/*` |
| **`@qf/composer`** | `@qf/core`, `@qf/tokens`, `@qf/motion`, `@qf/stage` | `react`, `remotion` | Mandatory imports of Layer 2 modules (use injected registry), `templates/*`, `episodes/*` |
| **`templates/*`** | `@qf/*` (via published ranges or packed tarballs) | `react`, `remotion`, `zod` | `episodes/*`, other `templates/*`, LZX brand assets |
| **`episodes/qf<number>`** | `@qf/*`, public `templates/*` API (if approved) | `react`, `remotion` | Other `episodes/qf<number>`, internal/private `templates/*` files |
| **`apps/studio`, `qa/*`** | Any workspace (hosting/auditing only) | `react`, `remotion`, `playwright-core` | Must never be imported by `packages/*` or `templates/*` |

> [!NOTE]
> **Sibling Independence:** Base Layer 2 modules never import each other. Integration adapters that compose multiple Layer 2 modules live in `@qf/composer` (via injected registry), `templates/*`, or `episodes/*`.

---

## 2. Dependency & Packaging Policy

1. **Peer vs. Normal Dependencies:**
   - Use **normal dependencies** for internal runtime helpers (`zod`, pure utilities) unless shared singleton identity or host compatibility requires a **peer dependency** (`react`, `remotion`, `three`, `@react-three/fiber`, `@remotion/three`).
   - Keep Remotion package versions aligned across the workspace.
   - Optional Three.js peers (`@qf/stage/three`, `@qf/world-3d/three`) must **never** be eagerly imported by default non-3D entry points.
2. **Externalization & Export Format:**
   - Start with **tested ESM + `.d.ts` declarations** (`"exports"` map in `package.json`). Add CJS only when an explicit consumer requires it.
   - Externalize host `react` / `remotion` / `three` peers in package builds.
   - Never rely on TypeScript `paths` aliases for package distribution (`tsc` does not rewrite emitted import paths).
3. **Determinism & Side-Effect Boundary:**
   - Inside `packages/*` and `templates/*`, forbid `Math.random()`, `Date.now()`, `performance.now()`, `requestAnimationFrame()`, `setTimeout()`, `setInterval()`, render-time `fetch()`, and `window.innerWidth`/`innerHeight`.
   - Use `deriveSeed(sceneId, entityId, beatId)` from `@qf/core`, explicit `localFrame`/`fps` props, and `ViewportState`.

---

## 3. Multi-Layer Enforcement (Not `tsconfig` References Alone)

TypeScript project references (`tsc --build`) organize compilation order, but do not by themselves prevent deep relative imports or runtime peer leaks. V3 enforces boundaries with four mechanisms:
1. **Graph-Aware ESLint (`eslint-plugin-boundaries` + `no-restricted-imports`):** Blocks cross-layer, sibling Layer 2, and non-deterministic API usage.
2. **Strict `package.json` `"exports"` Maps:** Blocks deep private path imports (e.g., `@qf/ui-sim/src/internal/...`).
3. **Negative Import & Isolation Fixtures:** Automated tests verifying that:
   - Importing `@qf/stage` or `@qf/world-3d` (default entries) succeeds with **no** `three` / `@remotion/three` installed.
   - Forbidden cross-layer imports fail lint/build as expected.
4. **Clean Packed-Consumer Smoke Tests:** `pnpm pack` (or `npm pack`) a module and install it into a clean temporary consumer without workspace aliases, Studio, or episode assets.

---

## 4. Episode Naming, Promotion & Asset Isolation

- **Episode Naming:** All new production episodes must use CEO-assigned `qf<number>` IDs (e.g., `episodes/qf6`). Placeholder names (`qf-001-example`, `qf-v3-pilot`) are retired.
- **Episode Promotion Rule:** Private visual experiments are **permitted** inside `episodes/qf<number>` while iterating. Promote a capability into `packages/*` only once its API is stable and multi-use value is demonstrated. Cross-episode imports remain **strictly forbidden**.
- **Template Asset Isolation:** Each standalone template owns its own `public/` asset root and `zod` `inputProps` schema. `apps/studio` mounts template/episode asset roots under namespaced prefixes to prevent collisions.
- **Brand & Licensing Gate:** No hardcoded LZX brand assets in `packages/*` or `templates/*`. Before commercial release, verify Remotion licensing eligibility and third-party rights for all fonts, icons, logos, models, and UI references.
