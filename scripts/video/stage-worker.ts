import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, getCompositions, renderStill } from '@remotion/renderer';
import { checkPlan, frameLayout, normalizePlan } from '../../apps/studio/production/plan.js';
import type { BuildIssue, VideoPlan } from '../../apps/studio/production/plan.js';
import { inspectPackage } from './intake.js';
import type { Intake } from './intake.js';
import { embeddedPlans } from './package-plan.js';
import { probeAsset } from './media.js';
import type { ProbedAsset } from './media.js';
import { digest, fileDigest, files, ps, readJson, safeOutput } from './build-files.js';
import { foundationWebpack } from '../webpack.js';
import type { WorkerResult } from './stage-runner.js';

interface Request { operation: string; dir: string; root: string; repository: string; payload: Record<string, unknown> }
class OperationError extends Error {
  constructor(readonly code: string, message: string, readonly details?: unknown) { super(message); }
}
async function execute(request: Request): Promise<{ data: unknown; artifacts?: string[] }> {
  const { operation, dir, repository, root, payload: p } = request;
  const string = (key: string): string => { if (typeof p[key] !== 'string') throw new Error(`Missing worker field: ${key}`); return p[key]; };
  const plan = () => readJson<VideoPlan>(string('planPath'));
  console.log(`[${operation}] Worker started; pid=${process.pid}`);
  switch (operation) {
    case 'package-intake': {
      const intake = p.intake ? p.intake as Intake : inspectPackage(string('input'));
      console.log(`Selected ${intake.source.name}; SHA256=${intake.source.sha256}; brief=${intake.briefPath}; episode=${intake.episodeId}`);
      return { data: intake, artifacts: [intake.sourceSnapshot, ...intake.files.map((f) => resolve(intake.packageRoot, f.path))] };
    }
    case 'select-authored-plan': {
      const intake = p.intake as Intake;
      const candidates = typeof p.planOverride === 'string' ? [resolve(p.planOverride)] : embeddedPlans(intake);
      if (candidates.length !== 1) throw new OperationError('AUTHORING_REQUIRED', candidates.length ? 'Multiple authored plans; select the intended plan.' : 'Read the supplied creative material and author the plan; no calendar fallback.');
      const source = candidates[0]!;
      const data = { source, sha256: fileDigest(source), bytes: readFileSync(source).length };
      console.log(`Authored source selected without normalizing it: ${source} (${data.bytes} bytes)`);
      return { data };
    }
    case 'validate-authored-plan': {
      const source = string('source'); const episodeId = string('episodeId');
      console.log(`Validate authored ${episodeId} video plan: ${source}`);
      let normalized: VideoPlan;
      try {
        const bytes = readFileSync(source);
        if (p.sourceSha256 && digest(bytes) !== p.sourceSha256) throw new Error('Authored source changed after selection; retry from the saved intake checkpoint');
        normalized = normalizePlan(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')), episodeId);
      }
      catch (error) { throw new OperationError('PLAN_SCHEMA_ERROR', error instanceof Error ? error.message : String(error), { source, episodeId }); }
      console.log(`Schema PASS: ${normalized.scenes.length} scenes, ${normalized.durationInFrames} frames, ${normalized.assets.length} assets`);
      const issues = checkPlan(normalized);
      for (const issue of issues) console.log(`[${issue.severity.toUpperCase()}] ${issue.location}: ${issue.message}`);
      const errors = issues.filter((i) => i.severity === 'error');
      if (errors.length) throw new OperationError('PLAN_CHECK_ERROR', `${errors.length} authored plan errors`, { issues, source, episodeId });
      const planPath = resolve(dir, 'normalized-plan.json'); writeFileSync(planPath, JSON.stringify(normalized, null, 2));
      console.log(`Validation PASS; warnings=${issues.length}; normalized=${planPath}`);
      return { data: { planPath, issues, scenes: normalized.scenes.length, durationInFrames: normalized.durationInFrames, assets: normalized.assets.length }, artifacts: [planPath] };
    }
    case 'local-asset-metadata': {
      const video = plan();
      const packageRoot = string('packageRoot');
      const planDir = typeof p.planDir === 'string' && p.planDir.trim() ? p.planDir : undefined;
      const probes = video.assets.map((asset) => {
        const rootDir = existsSync(resolve(packageRoot, asset.path)) || !planDir ? packageRoot : planDir;
        return probeAsset(asset, rootDir);
      });
      for (const audio of video.audio) {
        const source = probes.find((a) => a.id === audio.assetId)!;
        if (audio.startFrame + Math.ceil(source.durationSeconds! * 30) > video.durationInFrames + 1) throw new OperationError('AUDIO_TRUNCATED', `Audio ${audio.assetId} would be truncated`);
      }
      console.log(`Local metadata PASS: ${probes.length} assets, ${video.audio.length} audio tracks`);
      return { data: { probes } };
    }
    case 'project-generated': {
      const original = plan(); const probes = p.probes as ProbedAsset[];
      const project = resolve(dir, 'project'); const publicDir = resolve(project, 'public'); mkdirSync(resolve(publicDir, 'assets'), { recursive: true });
      const mapped: VideoPlan = { ...original, assets: original.assets.map((asset) => {
        const probe = probes.find((a) => a.id === asset.id)!; const path = `assets/${fileDigest(probe.absolute)}${probe.extension}`;
        copyFileSync(probe.absolute, resolve(publicDir, path)); return { ...asset, path };
      }) };
      const mappedPlanPath = resolve(project, 'plan.json'); writeFileSync(mappedPlanPath, JSON.stringify(mapped, null, 2));
      const module = (path: string) => { const result = relative(project, resolve(repository, path)).replaceAll('\\', '/').replace(/\.tsx?$/, '.js'); return JSON.stringify(result.startsWith('.') ? result : './' + result); };
      const entry = resolve(project, 'entry.tsx');
      writeFileSync(entry, `import {Composition,registerRoot,getRemotionEnvironment} from 'remotion';\nimport {PackageVideo} from ${module('apps/studio/production/PackageVideo.tsx')};\nimport type {VideoPlan} from ${module('apps/studio/production/plan.ts')};\nimport {Phone390Preview} from ${module('apps/studio/src/Phone390Preview.tsx')};\nimport {resolvePreviewMode} from ${module('apps/studio/src/preview-mode.ts')};\nimport plan from './plan.json';\nconst Video=({previewMode}:{previewMode:'master'|'phone390'})=>{const content=<PackageVideo plan={plan as VideoPlan}/>;return resolvePreviewMode(previewMode,getRemotionEnvironment())==='phone390'?<Phone390Preview>{content}</Phone390Preview>:content};\nconst Root=()=> <Composition id=${JSON.stringify(mapped.episodeId)} component={Video} width={1920} height={1080} fps={30} durationInFrames={${mapped.durationInFrames}} defaultProps={{previewMode:'master' as const}}/>;\nregisterRoot(Root);\n`);
      writeFileSync(resolve(project, 'package.json'), JSON.stringify({ name: `quickflow-${mapped.episodeId}-build`, private: true, type: 'module' }, null, 2));
      const entryRelative = relative(repository, entry).replaceAll('\\', '/'); const publicRelative = relative(repository, publicDir).replaceAll('\\', '/');
      const studioCommand = `npx remotion studio ${ps(entryRelative)} --public-dir=${ps(publicRelative)} --no-open`;
      const ownerRenderCommand = `npx remotion render ${ps(entryRelative)} ${mapped.episodeId} ${ps(`out/deliveries/${mapped.episodeId}.mp4`)} --public-dir=${ps(publicRelative)}`;
      writeFileSync(resolve(project, 'README.md'), `# ${mapped.episodeId}\n\nRepository-connected source project; one 1920×1080 master / 30 fps / ${mapped.durationInFrames} frames.\n\nRun in ${repository}:\n\nStudio:\n\n\`\`\`powershell\n${studioCommand}\n\`\`\`\n\nOwner-only full render (not executed):\n\n\`\`\`powershell\n${ownerRenderCommand}\n\`\`\`\n\nActual status and QA: ${resolve(root, 'BUILD_REPORT.json')}. Owner visual acceptance remains pending.\n`);
      console.log(`Generated one-master source: ${entry}`);
      return { data: { entry, project, publicDir, planPath: mappedPlanPath, studioCommand, ownerRenderCommand }, artifacts: files(project) };
    }
    case 'engine-build-type-lint-tests': {
      const npmCli = process.env.npm_execpath ?? resolve(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
      if (!existsSync(npmCli) || !npmCli.endsWith('npm-cli.js')) throw new Error('Trusted npm CLI not found');
      const result = spawnSync(process.execPath, [npmCli, 'run', 'check'], { cwd: repository, shell: false, windowsHide: true, stdio: 'inherit' });
      if (result.error || result.status !== 0) throw new OperationError('ENGINE_CHECK_FAILED', result.error?.message ?? `npm run check exited ${result.status}`);
      return { data: { command: 'npm run check', exitCode: 0 } };
    }
    case 'generated-project-types': {
      const result = spawnSync(process.execPath, [resolve(repository, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--skipLibCheck', '--jsx', 'react-jsx', '--module', 'esnext', '--moduleResolution', 'bundler', '--target', 'es2022', '--resolveJsonModule', '--esModuleInterop', string('entry')], { cwd: repository, shell: false, windowsHide: true, stdio: 'inherit' });
      if (result.error || result.status !== 0) throw new OperationError('PROJECT_TYPES_FAILED', result.error?.message ?? `Generated typecheck exited ${result.status}`);
      return { data: { exitCode: 0 } };
    }
    case 'arbitrary-frame-selection': {
      const video = plan(); const frames = new Set<number>(); let start = 0;
      for (const scene of video.scenes) { frames.add(start); frames.add(start + Math.floor(scene.durationFrames / 2)); frames.add(start + scene.durationFrames - 1); if (scene.transitionFrames) frames.add(start + scene.transitionFrames); start += scene.durationFrames; }
      const expected = new Map([...frames].map((f) => [f, JSON.stringify(frameLayout(video, f))]));
      for (const f of [...frames].reverse()) if (expected.get(f) !== JSON.stringify(frameLayout(video, f))) throw new OperationError('NONDETERMINISTIC_LAYOUT', `Layout changed at ${f}`);
      console.log(`Forward/reverse boundary evaluation PASS: ${frames.size} frames`);
      return { data: { frames: frames.size, fullVideoRender: false } };
    }
    case 'browser-bundle': {
      const bundlePath = await bundle({ entryPoint: string('entry'), publicDir: string('publicDir'), outDir: resolve(dir, 'bundle'), webpackOverride: foundationWebpack, onProgress: (percent) => console.log(`Bundle progress ${percent}%`) });
      return { data: { bundlePath }, artifacts: files(bundlePath) };
    }
    case 'composition-metadata': {
      const browser = await ensureBrowser(); if (!('path' in browser)) throw new Error(`No supported readiness browser: ${browser.type}`);
      const compositions = await getCompositions(string('bundlePath'), { browserExecutable: browser.path }); const video = plan();
      if (compositions.length !== 1 || compositions[0]?.id !== video.episodeId || compositions[0].width !== 1920 || compositions[0].height !== 1080 || compositions[0].fps !== 30 || compositions[0].durationInFrames !== video.durationInFrames) throw new OperationError('MASTER_METADATA_ERROR', 'Generated entry violates one-master/timing contract');
      console.log(`Composition metadata PASS: ${video.episodeId}, ${video.durationInFrames} frames`);
      return { data: { composition: compositions[0], browser: browser.path } };
    }
    case 'bounded-still-readiness': {
      const video = plan(); const requested = p.frames as number[] | undefined;
      const frames = requested ?? [0, Math.floor(video.durationInFrames / 3), Math.floor(2 * video.durationInFrames / 3), video.durationInFrames - 1];
      if (!frames.length || frames.length > 4 || frames.some((f) => !Number.isInteger(f) || f < 0 || f >= video.durationInFrames)) throw new OperationError('READINESS_FRAME_ERROR', 'Provide 1–4 valid frames, never a full-video render');
      const metadata = p.metadata as { composition: Awaited<ReturnType<typeof getCompositions>>[number]; browser: string };
      for (const frame of frames) {
        console.log(`Readiness frame ${frame} START (no image inspection)`);
        await renderStill({ serveUrl: string('bundlePath'), composition: metadata.composition, frame, browserExecutable: metadata.browser, output: resolve(dir, `frame-${frame}.png`), imageFormat: 'png' });
        console.log(`Readiness frame ${frame} PASS`);
      }
      return { data: { frames, visualInspection: false, fullVideoRender: false }, artifacts: frames.map((f) => resolve(dir, `frame-${f}.png`)) };
    }
    case 'delivery': {
      const project = p.project as { entry: string; project: string; publicDir: string; studioCommand: string; ownerRenderCommand: string };
      const issues = p.issues as BuildIssue[];
      const delivery = { ...project, bundlePath: string('bundlePath'), reportPath: resolve(root, 'BUILD_REPORT.json'), status: issues.length ? 'ready-with-warnings' : 'ready', ownerVisualAcceptance: 'pending', fullVideoRender: 'not executed' };
      const pointer = resolve(root, 'DELIVERY.json'); writeFileSync(pointer, JSON.stringify(delivery, null, 2));
      writeFileSync(resolve(root, 'README.md'), `# ${string('episodeId')} — render-ready project\n\nActual status: BUILD_REPORT.json. Project: ${project.project}\n\nStudio (from ${repository}):\n\n\`\`\`powershell\n${project.studioCommand}\n\`\`\`\n\nNo full MP4 rendered. Owner visual/readability acceptance remains pending.\n`);
      return { data: delivery, artifacts: [pointer, resolve(root, 'README.md')] };
    }
    default: throw new OperationError('UNKNOWN_OPERATION', `Unknown trusted engine operation: ${operation}`);
  }
}

const requestPath = process.argv[2]!; const resultPath = process.argv[3]!;
const request = readJson<Request>(requestPath);
safeOutput(resultPath, request.repository);
try {
  const output = await execute(request);
  const result: WorkerResult = { operation: request.operation, status: 'passed', ...output };
  writeFileSync(resultPath, JSON.stringify(result, null, 2));
  console.log(`[${request.operation}] RESULT passed: ${resultPath}`);
} catch (error) {
  const failure = error instanceof Error ? error : new Error(String(error));
  const result: WorkerResult = { operation: request.operation, status: 'failed', error: { code: error instanceof OperationError ? error.code : 'OPERATION_FAILED', message: failure.message, details: error instanceof OperationError ? error.details : { stack: failure.stack } } };
  writeFileSync(resultPath, JSON.stringify(result, null, 2));
  console.error(`[${request.operation}] ERROR ${result.error!.code}: ${failure.message}\nRESULT: ${resultPath}`);
  process.exitCode = 1;
}
