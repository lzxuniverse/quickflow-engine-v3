import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSelectedPackage } from './build.js';
import { assertRepository } from './intake.js';

const root = assertRepository(); const folder = resolve(root, 'out/self-test-input'); mkdirSync(folder, { recursive: true });
const input = resolve(folder, 'input(1).zip');
const plan = JSON.parse(readFileSync(resolve(root, 'docs/examples/video-plan.example.json'), 'utf8')) as unknown;
// A deterministic ZIP containing only synthetic text, an original SVG test mark and silent PCM.
const script = `import io,json,sys,wave,zipfile\np=json.load(sys.stdin)\nb=io.BytesIO()\nwith wave.open(b,'wb') as w:\n w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000);w.writeframes(bytes(16000))\nentries={'wrapper/BRIEF.md':b'Episode ID: qf1\\nBuild Purpose: synthetic-engine-test\\nNot a production assignment.','wrapper/arbitrary-content.dat':json.dumps(p['plan']).encode(),'wrapper/assets/mark.svg':b'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" rx="12" fill="#39d9f3"/></svg>','wrapper/assets/silence.wav':b.getvalue(),'wrapper/THUMBNAIL_PROMPT.md':b'Synthetic prompt preservation test. Do not generate a thumbnail.'}\nwith zipfile.ZipFile(p['output'],'w') as z:\n for name,content in entries.items():\n  i=zipfile.ZipInfo(name,(1980,1,1,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;z.writestr(i,content)\n`;
const made = spawnSync('python', ['-X', 'utf8', '-c', script], { encoding: 'utf8', input: JSON.stringify({ output: input, plan }), shell: false });
if (made.error || made.status !== 0) throw new Error(made.error?.message ?? made.stderr);
const args = ['--input', input, '--test-run'];
const first = await buildSelectedPackage(args);
const reportFile = resolve(first, 'BUILD_REPORT.json'); const before = statSync(reportFile).mtimeMs;
const report = JSON.parse(readFileSync(reportFile, 'utf8')) as { status: string; episodeId: string; syntheticTest: boolean; input: { name: string }; stages: { name: string }[] };
assert.ok(['ready', 'ready-with-warnings'].includes(report.status)); assert.equal(report.syntheticTest, true); assert.equal(report.episodeId, 'qf1'); assert.equal(report.input.name, 'input(1).zip');
assert.ok(report.stages.some((s) => s.name === 'bounded-still-readiness'));
const resumed = await buildSelectedPackage(args);
assert.equal(resumed, first); assert.equal(statSync(reportFile).mtimeMs, before);
const renamed = resolve(folder, 'renamed-package.payload'); copyFileSync(input, renamed);
assert.equal(await buildSelectedPackage(['--input', renamed, '--test-run']), first);
const receipts = readdirSync(resolve(first, 'invocations')).map((name) => JSON.parse(readFileSync(resolve(first, 'invocations', name), 'utf8')) as { input: { name: string }; reusedValidatedCheckpoint: boolean });
assert.ok(receipts.some((r) => r.input.name === 'renamed-package.payload' && r.reusedValidatedCheckpoint));
const evidence = { status: 'passed', purpose: 'synthetic engine verification, not an owner episode', report: reportFile, arbitraryFilename: 'input(1).zip', sameInputAndPlanResume: 'integrity-validated checkpoint reused without modifying its report', renamedAttachment: 'same exact bytes, new filename recorded in a separate invocation receipt' };
writeFileSync(resolve(folder, 'self-test-result.json'), JSON.stringify(evidence, null, 2));
console.log(JSON.stringify(evidence, null, 2));
