import { randomUUID } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { assertRepository, option } from './intake.js';
import type { Intake } from './intake.js';
import { digest, engineFingerprint, readJson, safeOutput } from './build-files.js';
import { StageFailure, StageRunner } from './stage-runner.js';
import type { PipelineReport } from './stage-runner.js';
import type { BuildIssue } from '../../apps/studio/production/plan.js';
import type { ProbedAsset } from './media.js';

interface Selection { source: string; sha256: string; bytes: number }
interface Validation { planPath: string; issues: BuildIssue[]; scenes: number; durationInFrames: number; assets: number }
interface Project { entry: string; project: string; publicDir: string; planPath: string; studioCommand: string; ownerRenderCommand: string }
interface Delivery extends Project { bundlePath: string; status: 'ready' | 'ready-with-warnings'; reportPath: string }
const stageNames = ['package-intake', 'validate-authored-plan', 'local-asset-metadata', 'project-generated', 'engine-build-type-lint-tests', 'generated-project-types', 'arbitrary-frame-selection', 'browser-bundle', 'composition-metadata', 'bounded-still-readiness', 'delivery'];
class Paused extends Error {}
function milliseconds(args: readonly string[], flag: string, fallback: number): number {
  const text = option(args, flag); const value = text === undefined ? fallback : Number(text);
  if (!Number.isInteger(value) || value < 1 || value > 3600000) throw new Error(`${flag} requires 1..3600000 ms`);
  return value;
}
function receipt(root: string, intake: Intake, reused: boolean, preflight: string): void {
  const folder = resolve(root, 'invocations'); mkdirSync(folder, { recursive: true });
  const path = resolve(folder, `${randomUUID()}.json`);
  writeFileSync(path, JSON.stringify({ input: intake.source, episodeId: intake.episodeId, reusedValidatedCheckpoint: reused, preflight, report: resolve(root, 'BUILD_REPORT.json'), at: new Date().toISOString() }, null, 2));
  console.log(`Exact-input invocation receipt: ${path}`);
}
function lock(root: string): () => void {
  const path = resolve(root, 'build.lock');
  if (existsSync(path)) {
    const prior = readJson<{ pid: number }>(path);
    if (!Number.isInteger(prior.pid) || prior.pid <= 0) throw new Error(`Invalid build lock: ${path}`);
    let alive = true;
    try { process.kill(prior.pid, 0); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ESRCH') alive = false; }
    if (alive) throw new Error(`Build is already running (PID ${prior.pid}); preserve ${path}`);
    unlinkSync(path);
  }
  const fd = openSync(path, 'wx'); writeFileSync(fd, JSON.stringify({ pid: process.pid })); closeSync(fd);
  return () => { if (existsSync(path)) unlinkSync(path); };
}
export async function buildSelectedPackage(args: readonly string[]): Promise<string> {
  const repository = assertRepository(); const input = option(args, '--input');
  if (!input) throw new Error('Use --input with the exact selected attachment path');
  const flags = ['--input', '--plan', '--resume', '--stop-after', '--validate-timeout-ms', '--stage-timeout-ms', '--readiness-frames'];
  for (let i = 0; i < args.length; i++) {
    if (flags.includes(args[i]!)) { i++; continue; }
    if (args[i] !== '--test-run') throw new Error(`Unsupported build argument: ${args[i]}`);
  }
  const stopAfter = option(args, '--stop-after');
  if (stopAfter && !stageNames.includes(stopAfter)) throw new Error(`Unknown --stop-after stage: ${stopAfter}`);
  const validationTimeout = milliseconds(args, '--validate-timeout-ms', 30000);
  const stageTimeout = milliseconds(args, '--stage-timeout-ms', 180000);
  const rawFrames = option(args, '--readiness-frames');
  const frames = rawFrames?.split(',').map(Number);
  if (frames && (!frames.length || frames.length > 4 || frames.some((f) => !Number.isSafeInteger(f) || f < 0))) throw new Error('--readiness-frames accepts 1–4 nonnegative frame numbers');
  const codeHash = engineFingerprint(repository); const inputPath = resolve(input); const override = option(args, '--plan');
  // Intake and plan selection are also observable/bounded, even before an episode ID exists.
  const preflightRoot = resolve(repository, 'out/build-preflight', randomUUID());
  const preflight = new StageRunner(preflightRoot, repository, { key: randomUUID(), engineHash: codeHash, episodeId: 'unresolved', status: 'building', inputPath });
  console.log(`PIPELINE_REPORT: ${preflight.reportPath}`);
  const intake = await preflight.run<Intake>('package-intake', 'Inspect exact selected ZIP and BRIEF', digest(inputPath), { input: inputPath }, stageTimeout);
  const selectionPayload: Record<string, unknown> = { intake };
  if (override) selectionPayload.planOverride = resolve(override);
  const selected = await preflight.run<Selection>('select-authored-plan', 'Locate authored plan source without validating it', digest(JSON.stringify(selectionPayload)), selectionPayload, stageTimeout);
  preflight.report.status = 'paused'; preflight.report.completedAt = new Date().toISOString(); preflight.save();
  const syntheticTest = args.includes('--test-run');
  const syntheticBrief = /build[_ -]?purpose\s*:\s*synthetic-engine-test/i.test(readFileSync(intake.briefPath, 'utf8'));
  if (syntheticTest !== syntheticBrief) throw new Error('Synthetic inputs require their explicit BRIEF purpose and --test-run; real episodes use neither.');
  // Keep the request identity stable across plan corrections; each stage separately fingerprints its dependencies.
  const key = digest(JSON.stringify({ input: intake.source.sha256, source: selected.source, engineHash: codeHash, syntheticTest }));
  const job = resolve(repository, 'out', syntheticTest ? 'self-test-builds' : 'builds', intake.episodeId, key.slice(0, 20)); mkdirSync(job, { recursive: true });
  const release = lock(job);
  try {
    const attempts = readdirSync(job).filter((s) => /^attempt-\d+$/.test(s)).sort((a, b) => Number(b.slice(8)) - Number(a.slice(8)));
    const resume = option(args, '--resume'); let output: string | undefined;
    if (resume) {
      const resolved = safeOutput(resolve(resume), repository); output = resolved.endsWith('.json') ? dirname(resolved) : resolved;
      const prior = readJson<PipelineReport>(resolve(output, 'BUILD_REPORT.json'));
      if (prior.key !== key || prior.engineHash !== codeHash) throw new Error('Resume report does not match this ZIP, plan path or engine version; start a new build.');
    } else {
      for (const name of attempts) {
        const candidate = resolve(job, name); const path = resolve(candidate, 'BUILD_REPORT.json');
        if (!existsSync(path)) continue;
        let prior: PipelineReport; try { prior = readJson<PipelineReport>(path); } catch { continue; }
        if (prior.schema !== 'quickflow.build-report.v2') continue;
        const runner = new StageRunner(candidate, repository, { key, engineHash: codeHash, episodeId: intake.episodeId, status: 'building' });
        if (prior.authoredPlanSha256 === selected.sha256 && JSON.stringify(prior.readinessFrames) === JSON.stringify(frames ?? null) && runner.complete()) {
          receipt(candidate, intake, true, preflight.reportPath); console.log(`Validated completed build reused: ${runner.reportPath}`); return candidate;
        }
        // Resume failed/paused operations. Never overwrite an edited or changed completed delivery.
        if (!['ready', 'ready-with-warnings'].includes(prior.status)) { output = candidate; break; }
      }
    }
    output ??= resolve(job, `attempt-${Math.max(0, ...attempts.map((s) => Number(s.slice(8)))) + 1}`);
    const runner = new StageRunner(output, repository, { key, engineHash: codeHash, episodeId: intake.episodeId, status: 'building', syntheticTest, input: intake.source });
    console.log(`PIPELINE_REPORT: ${runner.reportPath}`);
    if (runner.complete() && runner.report.authoredPlanSha256 === selected.sha256 && JSON.stringify(runner.report.readinessFrames) === JSON.stringify(frames ?? null)) {
      receipt(output, intake, true, preflight.reportPath); return output;
    }
    runner.report.authoredPlanSha256 = selected.sha256; runner.report.planSource = selected.source; runner.report.readinessFrames = frames ?? null; runner.report.latestPreflight = preflight.reportPath;
    runner.report.status = 'building'; delete runner.report.blocker; runner.save();
    receipt(output, intake, false, preflight.reportPath);
    const run = async <T>(name: string, label: string, signature: unknown, payload: Record<string, unknown>, timeout = stageTimeout): Promise<T> => {
      const data = await runner.run<T>(name, label, digest(JSON.stringify(signature)), payload, timeout);
      if (name === stopAfter) { runner.report.status = 'paused'; runner.save(); throw new Paused(`Stopped after completed checkpoint ${name}`); }
      return data;
    };
    try {
      await run<Intake>('package-intake', `Use verified ${intake.episodeId} ZIP intake`, { sha256: intake.source.sha256, files: intake.files }, { intake }, stageTimeout);
      const validation = await run<Validation>('validate-authored-plan', `Validate authored ${intake.episodeId} video plan`, { intake: runner.token('package-intake'), authoredSha256: selected.sha256 }, { source: selected.source, sourceSha256: selected.sha256, episodeId: intake.episodeId }, validationTimeout);
      const issues = [...validation.issues];
      for (const file of intake.files.filter((f) => /thumbnail/i.test(f.path) && /\.(md|txt|json)$/i.test(f.path) && f.size === 0)) issues.push({ severity: 'warning', location: file.path, message: 'Empty supplied thumbnail prompt preserved; no image generated.' });
      runner.report.issues = issues; runner.report.ownerVisualAcceptance = 'pending'; runner.report.fullVideoRender = 'not executed'; runner.save();
      const assets = await run<{ probes: ProbedAsset[] }>('local-asset-metadata', 'Validate local image/audio metadata', runner.token('validate-authored-plan'), { planPath: validation.planPath, packageRoot: intake.packageRoot, planDir: dirname(selected.source) });
      const project = await run<Project>('project-generated', 'Generate isolated one-master Remotion project', { validated: runner.token('validate-authored-plan'), assets: runner.token('local-asset-metadata') }, { planPath: validation.planPath, probes: assets.probes });
      await run('engine-build-type-lint-tests', 'Run shared engine build, typecheck, lint and tests', codeHash, {});
      await run('generated-project-types', 'Typecheck the generated production entry', { project: runner.token('project-generated'), engine: runner.token('engine-build-type-lint-tests') }, { entry: project.entry });
      await run('arbitrary-frame-selection', 'Check authored layouts forward and backwards', runner.token('validate-authored-plan'), { planPath: validation.planPath });
      const browser = await run<{ bundlePath: string }>('browser-bundle', 'Bundle the production project for Studio/render readiness', { project: runner.token('project-generated'), types: runner.token('generated-project-types') }, { entry: project.entry, publicDir: project.publicDir });
      const metadata = await run<Record<string, unknown>>('composition-metadata', 'Resolve the actual production composition', { bundle: runner.token('browser-bundle'), validation: runner.token('validate-authored-plan') }, { bundlePath: browser.bundlePath, planPath: validation.planPath });
      const readinessPayload: Record<string, unknown> = { bundlePath: browser.bundlePath, planPath: validation.planPath, metadata };
      if (frames) readinessPayload.frames = frames;
      await run('bounded-still-readiness', 'Check up to four affected-scene frames, without visual QA', { metadata: runner.token('composition-metadata'), frames: frames ?? null }, readinessPayload);
      const delivery = await run<Delivery>('delivery', 'Write reviewable delivery paths and owner commands', { project: runner.token('project-generated'), bundle: runner.token('browser-bundle'), readiness: runner.token('bounded-still-readiness') }, { project, bundlePath: browser.bundlePath, episodeId: intake.episodeId, issues });
      runner.report.status = delivery.status; runner.report.completedAt = new Date().toISOString(); runner.report.studioCommand = delivery.studioCommand; runner.report.ownerRenderCommand = delivery.ownerRenderCommand; runner.report.delivery = delivery; runner.save();
      console.log(`Render-ready ${syntheticTest ? 'synthetic test' : intake.episodeId}: ${runner.reportPath}`);
      return output;
    } catch (error) {
      if (error instanceof Paused) { console.log(`PAUSED: ${error.message}\nResume: same command without --stop-after, or --resume ${runner.reportPath}`); return output; }
      runner.report.status = 'failed'; runner.report.blocker = error instanceof Error ? error.message : String(error); runner.save(); throw error;
    }
  } finally { release(); }
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/scripts/video/build.ts')) {
  buildSelectedPackage(process.argv.slice(2)).then((output) => {
    const reportPath = resolve(output, 'BUILD_REPORT.json');
    console.log(`PIPELINE_REPORT: ${reportPath}\nPIPELINE_STATUS: ${readJson<PipelineReport>(reportPath).status}`);
  }).catch((error: unknown) => {
    if (error instanceof StageFailure) console.error(`PIPELINE_REPORT: ${error.reportPath}\nPIPELINE_STATUS: failed`);
    console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1;
  });
}
