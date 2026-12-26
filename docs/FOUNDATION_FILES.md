# Foundation Steps 1–2 — changed file inventory

## Subsequent package-build workflow extension

The owner subsequently authorized shared intake/build/engineering-QA automation. Added:

- `AGENTS.md`
- `scripts/video/extract_package.py`
- `scripts/video/intake.ts`
- `scripts/video/package-plan.ts`
- `scripts/video/inspect.ts`
- `scripts/video/media.ts`
- `scripts/video/build.ts`
- `scripts/video/self-test.ts`
- `apps/studio/production/plan.ts`
- `apps/studio/production/PackageVideo.tsx`
- `tests/package-build.test.ts`
- `docs/PACKAGE_BUILD_WORKFLOW.md`
- `docs/PACKAGE_BUILD_VERIFICATION.md`
- `docs/examples/video-plan.example.json`

Updated README, npm scripts, Studio TypeScript inclusion, reusable UI status/panel/calendar behavior, foundation tests, and all five architecture documents. The calendar fixture now explicitly supplies its own calendar-specific status label. The owner's saved Studio preview preference is preserved. No new external dependency, production ID assignment, full MP4, thumbnail, commit or push was made. Generated self-test/intake/build artifacts stay under ignored `out/`.

Paths are relative to the verified V3 repository. No commit or push was made. Existing architecture/assessment files were reconciled; source/configuration below was added. Generated `node_modules/`, package `dist/`, and `out/` artifacts are ignored and excluded.

## Latest single-master correction

Updated the sole composition registration, removed dedicated vertical fixture layout/format branches, added a guarded Studio-only Phone390 mode, enlarged primary UI and screen-space captions, and updated device/read-time/registration checks. Reconciled all five architecture documents, README, assessment, reference policy and this evidence record. Existing staged work is preserved.

New development-only files:

- `apps/studio/src/Phone390Preview.tsx`
- `apps/studio/src/preview-mode.ts`

## Root configuration and startup

- `README.md`
- `.node-version`
- `.npmrc`
- `package.json`
- `package-lock.json`
- `eslint.config.mjs`
- `remotion.config.ts`
- `tsconfig.json`
- `tsconfig.base.json`
- `tsconfig.check.json`

## Packages, Studio fixture and engineering tooling

- `apps/studio/fixtures/calendar-workflow/CalendarWorkflow.tsx`
- `apps/studio/fixtures/calendar-workflow/shots.ts`
- `apps/studio/fixtures/calendar-workflow/story.ts`
- `apps/studio/package.json`
- `apps/studio/src/index.ts`
- `apps/studio/src/Root.tsx`
- `apps/studio/src/Phone390Preview.tsx`
- `apps/studio/src/preview-mode.ts`
- `apps/studio/tsconfig.json`
- `packages/composer/package.json`
- `packages/composer/src/index.ts`
- `packages/composer/tsconfig.json`
- `packages/core/package.json`
- `packages/core/src/index.ts`
- `packages/core/tsconfig.json`
- `packages/flows/package.json`
- `packages/flows/src/index.ts`
- `packages/flows/src/react.tsx`
- `packages/flows/tsconfig.json`
- `packages/motion/package.json`
- `packages/motion/src/index.ts`
- `packages/motion/tsconfig.json`
- `packages/narrative/package.json`
- `packages/narrative/src/index.tsx`
- `packages/narrative/tsconfig.json`
- `packages/stage/package.json`
- `packages/stage/src/index.ts`
- `packages/stage/src/react.tsx`
- `packages/stage/tsconfig.json`
- `packages/tokens/package.json`
- `packages/tokens/src/index.ts`
- `packages/tokens/tsconfig.json`
- `packages/ui-sim/package.json`
- `packages/ui-sim/src/index.ts`
- `packages/ui-sim/src/react.tsx`
- `packages/ui-sim/tsconfig.json`
- `packages/world-3d/package.json`
- `packages/world-3d/src/index.tsx`
- `packages/world-3d/tsconfig.json`
- `scripts/boundary-rule.mjs`
- `scripts/verify-preview.ts`
- `scripts/webpack.ts`
- `tests/foundation.test.ts`

## Documentation

- `V3_TECHNICAL_ASSESSMENT.md`
- `references/README.md`
- `docs/FOUNDATION_VERIFICATION.md`
- `docs/FOUNDATION_FILES.md`
- `docs/architecture/V3_ADR_AND_TRACEABILITY.md`
- `docs/architecture/V3_DEPENDENCY_RULES.md`
- `docs/architecture/V3_IMPLEMENTATION_ROADMAP.md`
- `docs/architecture/V3_MODULE_CATALOG.md`
- `docs/architecture/V3_SYSTEM_ARCHITECTURE.md`

## Existing asset inspected, unchanged

- `references/QuickFlow_V3_Visual_Proof.mp4`: supplied approved reference; not ignored, not embedded or modified.

No `CREATIVE_PLAYBOOK.md` was invented. No production episode or qf ID was created. `.gitignore` was inspected but not changed.
