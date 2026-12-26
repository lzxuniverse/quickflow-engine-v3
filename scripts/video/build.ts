import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, getCompositions, renderStill } from '@remotion/renderer';
import { checkPlan, frameLayout } from '../../apps/studio/production/plan.js';
import type { VideoPlan } from '../../apps/studio/production/plan.js';
import { foundationWebpack } from '../webpack.js';
import { assertRepository, inspectPackage, option } from './intake.js';
import type { Intake } from './intake.js';
import { selectPlan } from './package-plan.js';
import { probeAsset } from './media.js';

const sha = (data: string | Buffer): string => createHash('sha256').update(data).digest('hex');
function fileDigest(path: string): string {
  const hash = createHash('sha256'); const fd = openSync(path, 'r'); const chunk = Buffer.allocUnsafe(1024 * 1024);
  try { let count: number; while ((count = readSync(fd, chunk, 0, chunk.length, null)) > 0) hash.update(chunk.subarray(0, count)); } finally { closeSync(fd); }
  return hash.digest('hex');
}
function files(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (['node_modules', 'dist', '__pycache__'].includes(entry.name)) return [];
    const file = resolve(folder, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected output/source symlink: ${file}`);
    return entry.isDirectory() ? files(file) : entry.isFile() ? [file] : [];
  });
}
function engineFingerprint(root: string): string {
  const source = ['AGENTS.md', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'tsconfig.check.json', 'tsconfig.json', 'eslint.config.mjs', 'remotion.config.ts'].map((p) => resolve(root, p));
  for (const folder of ['packages', 'apps/studio/production', 'apps/studio/src', 'scripts', 'tests']) source.push(...files(resolve(root, folder)));
  return sha(source.sort().map((p) => `${relative(root, p)}:${fileDigest(p)}`).join('\n'));
}
function run(root: string, args: string[], log: string): void {
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', shell: false, maxBuffer: 32 * 1024 * 1024 });
  writeFileSync(log, `${result.stdout ?? ''}\n${result.stderr ?? ''}`);
  if (result.error || result.status !== 0) throw new Error(`Engineering command failed; see ${log}: ${result.error?.message ?? `exit ${result.status}`}`);
}
const ps = (value: string): string => `'${value.replaceAll("'", "''")}'`;
function sampleFrames(plan: VideoPlan): number[] {
  const candidates = new Set<number>([0, plan.durationInFrames - 1]);
  let start = 0;
  for (const scene of plan.scenes) {
    candidates.add(start + Math.floor(scene.durationFrames / 2));
    candidates.add(start + scene.transitionFrames);
    start += scene.durationFrames;
  }
  const sorted = [...candidates].sort((a, b) => a - b);
  // At most four bounded stills regardless of episode length; no scene-by-scene visual gate.
  return sorted.length <= 4 ? sorted : [sorted[0]!, sorted[Math.floor(sorted.length / 3)]!, sorted[Math.floor(2 * sorted.length / 3)]!, sorted.at(-1)!];
}
function selectorCheck(plan: VideoPlan): number {
  const frames = new Set<number>(); let start = 0;
  for (const scene of plan.scenes) {
    frames.add(start); frames.add(start + Math.floor(scene.durationFrames / 2)); frames.add(start + scene.durationFrames - 1);
    if (scene.transitionFrames) frames.add(start + scene.transitionFrames);
    start += scene.durationFrames;
  }
  const baseline = new Map([...frames].map((f) => [f, JSON.stringify(frameLayout(plan, f))]));
  for (const f of [...frames].reverse()) if (baseline.get(f) !== JSON.stringify(frameLayout(plan, f))) throw new Error(`Non-deterministic frame selection at ${f}`);
  return frames.size;
}
function integrity(root: string): { path: string; sha256: string }[] {
  return [...['project', 'bundle', 'logs', 'readiness'].flatMap((folder) => files(resolve(root, folder))), resolve(root, 'INPUT_INVENTORY.json'), resolve(root, 'AUTHORING_PLAN.json')].sort().map((p) => ({ path: relative(root, p), sha256: fileDigest(p) }));
}
function validDelivery(root: string, report: Record<string, unknown>): boolean {
  const entries = report.integrity as { path: string; sha256: string }[] | undefined;
  if (!entries?.length || !['ready', 'ready-with-warnings'].includes(String(report.status))) return false;
  try { return JSON.stringify(entries) === JSON.stringify(integrity(root)); } catch { return false; }
}
function invocation(output: string, intake: Intake, reused: boolean): void {
  const folder = resolve(output, 'invocations'); mkdirSync(folder, { recursive: true });
  const receipt = resolve(folder, `${randomUUID()}.json`);
  writeFileSync(receipt, JSON.stringify({ input: intake.source, episodeId: intake.episodeId, reusedValidatedCheckpoint: reused, report: resolve(output, 'BUILD_REPORT.json'), at: new Date().toISOString() }, null, 2));
  console.log(`Exact-input invocation receipt: ${receipt}`);
}

export async function buildSelectedPackage(args: readonly string[]): Promise<string> {
  const root = assertRepository(); const input = option(args, '--input');
  if (!input) throw new Error('Use --input with the exact selected attachment path');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' || args[i] === '--plan') { i++; continue; }
    if (args[i] !== '--test-run') throw new Error(`Unsupported build argument: ${args[i]}`);
  }
  const intake = inspectPackage(input);
  const selected = selectPlan(intake, option(args, '--plan'));
  const syntheticTest = args.includes('--test-run');
  const syntheticBrief = /build[_ -]?purpose\s*:\s*synthetic-engine-test/i.test(readFileSync(intake.briefPath, 'utf8'));
  if (syntheticTest !== syntheticBrief) throw new Error('Synthetic inputs must declare Build Purpose: synthetic-engine-test and use --test-run; real episodes must use neither.');
  const engineHash = engineFingerprint(root);
  const key = sha(JSON.stringify({ input: intake.source.sha256, plan: selected.plan, authoredPlanSha256: fileDigest(selected.source), engineHash }));
  const job = resolve(root, 'out', syntheticTest ? 'self-test-builds' : 'builds', intake.episodeId, key.slice(0, 20));
  mkdirSync(job, { recursive: true });
  const attempts = readdirSync(job).filter((name) => /^attempt-\d+$/.test(name)).sort((a, b) => Number(b.slice(8)) - Number(a.slice(8)));
  for (const attempt of attempts) {
    const priorOutput = resolve(job, attempt); const priorPath = resolve(priorOutput, 'BUILD_REPORT.json');
    if (!existsSync(priorPath)) continue;
    let prior: Record<string, unknown>;
    try { prior = JSON.parse(readFileSync(priorPath, 'utf8')) as Record<string, unknown>; } catch { continue; }
    if (prior.key === key && validDelivery(priorOutput, prior)) {
      invocation(priorOutput, intake, true);
      console.log(`Validated checkpoint reused: ${priorPath}`);
      return priorOutput;
    }
  }
  const lockPath = resolve(job, 'build.lock');
  if (existsSync(lockPath)) {
    const lock = JSON.parse(readFileSync(lockPath, 'utf8')) as { pid: number };
    let alive = true;
    try { process.kill(lock.pid, 0); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ESRCH') alive = false; }
    if (alive) throw new Error(`This exact build is already in progress (PID ${lock.pid}); preserve its checkpoint.`);
    unlinkSync(lockPath);
  }
  const lock = openSync(lockPath, 'wx'); writeFileSync(lock, JSON.stringify({ pid: process.pid, key })); closeSync(lock);
  // Preserve failed/edited attempts. Never overwrite an owner's prior generated project.
  const output = resolve(job, `attempt-${Math.max(0, ...attempts.map((a) => Number(a.slice(8)))) + 1}`);
  mkdirSync(output);
  const reportPath = resolve(output, 'BUILD_REPORT.json');
  const report: Record<string, unknown> = { status: 'building', key, syntheticTest, episodeId: intake.episodeId, input: intake.source, inputSnapshot: intake.sourceSnapshot, planSource: selected.source, engineHash, startedAt: new Date().toISOString(), stages: [] };
  const stages = report.stages as { name: string; status: string; evidence?: unknown }[];
  const save = () => writeFileSync(reportPath, JSON.stringify(report, null, 2));
  const passed = (name: string, evidence: unknown) => { stages.push({ name, status: 'passed', evidence }); save(); };
  save();
  try {
    const issues = checkPlan(selected.plan);
    for (const file of intake.files.filter((f) => /thumbnail/i.test(f.path) && /\.(md|txt|json)$/i.test(f.path) && f.size === 0)) issues.push({ severity: 'warning', location: file.path, message: 'Supplied thumbnail prompt is empty; preserved without image generation.' });
    report.issues = issues;
    if (issues.some((i) => i.severity === 'error')) throw new Error('Authored plan fails essential-focus/text checks; inspect BUILD_REPORT.json and correct the plan without overriding editorial intent.');
    passed('intake-and-plan', { exactInputSha256: intake.source.sha256, brief: intake.briefPath, sourcePlan: selected.source, files: intake.files.length });
    writeFileSync(resolve(output, 'INPUT_INVENTORY.json'), JSON.stringify(intake, null, 2));
    copyFileSync(selected.source, resolve(output, 'AUTHORING_PLAN.json'));
    const probes = selected.plan.assets.map((asset) => probeAsset(asset, intake.packageRoot));
    for (const track of selected.plan.audio) {
      const probe = probes.find((p) => p.id === track.assetId)!;
      if (track.startFrame + Math.ceil(probe.durationSeconds! * 30) > selected.plan.durationInFrames + 1) throw new Error(`Audio ${track.assetId} would be cut off by the master timeline; resolve alignment/duration instead of silently truncating it.`);
    }
    passed('local-asset-metadata', probes.map(({ id, originalPath, kind, extension, durationSeconds }) => ({ id, originalPath, kind, extension, durationSeconds })));
    const project = resolve(output, 'project'); const publicDir = resolve(project, 'public');
    mkdirSync(resolve(publicDir, 'assets'), { recursive: true });
    const plan: VideoPlan = { ...selected.plan, assets: selected.plan.assets.map((asset) => {
      const probe = probes.find((p) => p.id === asset.id)!;
      const path = `assets/${fileDigest(probe.absolute)}${probe.extension}`;
      copyFileSync(probe.absolute, resolve(publicDir, path));
      return { ...asset, path };
    }) };
    writeFileSync(resolve(project, 'plan.json'), JSON.stringify(plan, null, 2));
    let runtime = relative(project, resolve(root, 'apps/studio/production/PackageVideo.tsx')).replaceAll('\\', '/').replace(/\.tsx$/, '.js');
    if (!runtime.startsWith('.')) runtime = './' + runtime;
    const entry = resolve(project, 'entry.tsx');
    const devPreview = relative(project, resolve(root, 'apps/studio/src/Phone390Preview.tsx')).replaceAll('\\', '/').replace(/\.tsx$/, '.js');
    const devGuard = relative(project, resolve(root, 'apps/studio/src/preview-mode.ts')).replaceAll('\\', '/').replace(/\.ts$/, '.js');
    writeFileSync(entry, `import {Composition, registerRoot, getRemotionEnvironment} from 'remotion';\nimport {PackageVideo} from ${JSON.stringify(runtime)};\nimport type {VideoPlan} from ${JSON.stringify(runtime.replace('PackageVideo.js', 'plan.js'))};\nimport {Phone390Preview} from ${JSON.stringify(devPreview)};\nimport {resolvePreviewMode} from ${JSON.stringify(devGuard)};\nimport plan from './plan.json';\nconst Video = ({previewMode}: {previewMode:'master'|'phone390'}) => {const content=<PackageVideo plan={plan as VideoPlan}/>;return resolvePreviewMode(previewMode,getRemotionEnvironment())==='phone390'?<Phone390Preview>{content}</Phone390Preview>:content};\nconst Root = () => <Composition id=${JSON.stringify(intake.episodeId)} component={Video} width={1920} height={1080} fps={30} durationInFrames={${plan.durationInFrames}} defaultProps={{previewMode:'master' as const}}/>;\nregisterRoot(Root);\n`);
    writeFileSync(resolve(project, 'package.json'), JSON.stringify({ name: `quickflow-${intake.episodeId}-build`, private: true, type: 'module', description: 'Repository-connected render-ready project; not a standalone commercial extraction.' }, null, 2));
    passed('project-generated', { entry, durationInFrames: plan.durationInFrames, assets: plan.assets.length });
    const logs = resolve(output, 'logs'); mkdirSync(logs, { recursive: true });
    const npmCli = process.env.npm_execpath ?? resolve(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
    if (!existsSync(npmCli) || !npmCli.endsWith('npm-cli.js')) throw new Error('Cannot locate the trusted installed npm CLI');
    console.log('Running reusable engine build/type/lint/tests…');
    run(root, [npmCli, 'run', 'check'], resolve(logs, 'engine-check.log'));
    passed('engine-build-type-lint-tests', { log: relative(output, resolve(logs, 'engine-check.log')) });
    run(root, [resolve(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--skipLibCheck', '--jsx', 'react-jsx', '--module', 'esnext', '--moduleResolution', 'bundler', '--target', 'es2022', '--resolveJsonModule', '--esModuleInterop', entry], resolve(logs, 'project-types.log'));
    passed('generated-project-types', { log: 'logs/project-types.log' });
    passed('arbitrary-frame-selection', { frames: selectorCheck(plan), evaluation: 'forward and reversed boundary/midpoint selection, not full-video rendering' });
    const serveUrl = await bundle({ entryPoint: entry, publicDir, outDir: resolve(output, 'bundle'), webpackOverride: foundationWebpack });
    const browser = await ensureBrowser();
    if (!('path' in browser)) throw new Error(`No supported readiness browser: ${browser.type}`);
    const compositions = await getCompositions(serveUrl, { browserExecutable: browser.path });
    if (compositions.length !== 1 || compositions[0]?.id !== intake.episodeId || compositions[0].width !== 1920 || compositions[0].height !== 1080 || compositions[0].fps !== 30 || compositions[0].durationInFrames !== plan.durationInFrames) throw new Error('Generated project violates the single-master/timing contract');
    passed('composition-metadata', { ids: compositions.map((c) => c.id), width: 1920, height: 1080, fps: 30, durationInFrames: plan.durationInFrames });
    const stills = resolve(output, 'readiness'); mkdirSync(stills, { recursive: true });
    const frames = sampleFrames(plan);
    for (const frame of frames) await renderStill({ serveUrl, composition: compositions[0], frame, browserExecutable: browser.path, output: resolve(stills, `frame-${frame}.png`), imageFormat: 'png' });
    passed('bounded-still-readiness', { frames, visualInspection: false, fullVideoRender: false });
    const entryRelative = relative(root, entry).replaceAll('\\', '/'); const publicRelative = relative(root, publicDir).replaceAll('\\', '/');
    const studioCommand = `npx remotion studio ${ps(entryRelative)} --public-dir=${ps(publicRelative)} --no-open`;
    const renderCommand = `npx remotion render ${ps(entryRelative)} ${intake.episodeId} ${ps(`out/deliveries/${intake.episodeId}.mp4`)} --public-dir=${ps(publicRelative)}`;
    report.status = issues.length ? 'ready-with-warnings' : 'ready';
    report.completedAt = new Date().toISOString(); report.studioCommand = studioCommand; report.ownerRenderCommand = renderCommand;
    report.ownerVisualAcceptance = 'pending'; report.fullVideoRender = 'not executed';
    report.unusedInputFiles = intake.files.filter((f) => !selected.plan.assets.some((a) => a.path === f.path)).map((f) => f.path);
    report.thumbnailPromptFiles = intake.files.filter((f) => /thumbnail/i.test(f.path) && /\.(md|txt|json)$/i.test(f.path)).map((f) => f.path);
    writeFileSync(resolve(project, 'README.md'), `# ${intake.episodeId} — render-ready build\n\n${syntheticTest ? '**Synthetic engine test; not an owner episode.**\n\n' : ''}Title: ${plan.title}\n\nRun commands from ${root}. This source project uses the current engine checkout; its browser bundle is included. This is not a standalone commercial extraction.\n\nStudio:\n\n\`\`\`powershell\n${studioCommand}\n\`\`\`\n\nOwner-only full render command (not executed by agent):\n\n\`\`\`powershell\n${renderCommand}\n\`\`\`\n\nOne 1920×1080 master, ${plan.durationInFrames} frames at 30 fps. Owner visual/readability acceptance pending. See ../BUILD_REPORT.json for actual checks, warnings and input provenance. No full MP4 or thumbnail was generated.\n`);
    report.integrity = integrity(output); save();
    invocation(output, intake, false);
    console.log(`Render-ready ${syntheticTest ? 'synthetic test' : intake.episodeId}: ${reportPath}`);
    return output;
  } catch (error) {
    report.status = 'failed'; report.blocker = error instanceof Error ? error.message : String(error); save();
    throw error;
  } finally { unlinkSync(lockPath); }
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/scripts/video/build.ts')) {
  buildSelectedPackage(process.argv.slice(2)).catch((error: unknown) => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
}
