import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { bundle } from '@remotion/bundler';
import { getCompositions, renderStill, ensureBrowser } from '@remotion/renderer';
import { foundationWebpack } from './webpack.js';

// Bounded render-readiness for the sole master. No Shorts, phone deliverable, video encoding or visual QA.
const output = resolve('out/readiness/single-master');
await mkdir(output, { recursive: true });
const browser = await ensureBrowser();
if (!('path' in browser)) throw new Error(`No supported render-readiness browser is available: ${browser.type}`);
const serveUrl = await bundle({ entryPoint: resolve('apps/studio/src/index.ts'), outDir: resolve('out/studio-bundle'), webpackOverride: foundationWebpack });
// Deliberately request the developer mode: the rendering guard must keep it out of outputs.
const inputProps = { previewMode: 'phone390', showGuides: false };
const compositions = await getCompositions(serveUrl, { browserExecutable: browser.path, inputProps });
if (compositions.length !== 1 || compositions[0]?.id !== 'CalendarWorkflow-16x9') throw new Error('Single-master policy violated: unexpected registered compositions');
const composition = compositions[0];
if (composition.width !== 1920 || composition.height !== 1080 || composition.durationInFrames !== 900 || composition.fps !== 30) throw new Error('Unexpected master metadata');
const results = [];
for (const frame of [480, 720]) {
  const start = performance.now();
  await renderStill({ serveUrl, composition, frame, inputProps, output: resolve(output, `${composition.id}-${frame}.png`), browserExecutable: browser.path, imageFormat: 'png' });
  results.push({ id: composition.id, frame, width: composition.width, height: composition.height, fps: composition.fps, durationInFrames: composition.durationInFrames, renderMilliseconds: Math.round(performance.now() - start) });
  console.log(`${composition.id} / frame ${frame}: single-master readiness passed`);
}
await writeFile(resolve(output, 'results.json'), JSON.stringify({ node: process.version, platform: process.platform, browser: browser.path, registeredIds: compositions.map((c) => c.id), inputProps, results, limitations: 'Phone390 is Studio-only; no visual inspection, full MP4, physical-phone test, or owner visual acceptance.' }, null, 2));
