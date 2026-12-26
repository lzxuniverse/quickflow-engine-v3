import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CalendarDaySurface, ChatSurface } from '@qf/ui-sim/react';
import { checkPlan, frameLayout, normalizePlan } from '../apps/studio/production/plan.js';
import { inspectPackage, parseEpisodeId } from '../scripts/video/intake.js';
import { embeddedPlans, selectPlan } from '../scripts/video/package-plan.js';
import { probeAsset } from '../scripts/video/media.js';

const testRoot = resolve('out/test-runs'); mkdirSync(testRoot, { recursive: true });
const work = mkdtempSync(resolve(testRoot, 'package-'));
function archive(name: string, entries: [string, string, number?][]): string {
  const output = resolve(work, name);
  const script = `import json,sys,zipfile\np=json.load(sys.stdin)\nwith zipfile.ZipFile(p['output'],'w') as z:\n for name,content,mode in p['entries']:\n  i=zipfile.ZipInfo(name,(1980,1,1,0,0,0)); i.create_system=3; i.external_attr=mode or (0o100644 << 16); z.writestr(i,content)\n`;
  const result = spawnSync('python', ['-X', 'utf8', '-c', script], { input: JSON.stringify({ output, entries: entries.map(([p, c, m]) => [p, c, m ?? null]) }), encoding: 'utf8', shell: false });
  assert.equal(result.status, 0, result.stderr); return output;
}
const planInput = () => ({ schema: 'quickflow.video.v1', title: 'Synthetic contract test', assets: [], scenes: [
  { id: 'inspect', title: 'Inspect the supplied package.', caption: 'The package content is the input.', durationFrames: 150, entities: [{ id: 'app', kind: 'panel', title: 'Input receiver', body: 'Read the actual brief.', essential: true, rect: { x: 64, y: 210, width: 1080, height: 702 } }, { id: 'service', kind: 'service', label: 'Build service', essential: false, rect: { x: 1400, y: 400, width: 240, height: 288 } }], flows: [{ from: 'app', to: 'service', startFrame: 30, endFrame: 110 }] },
  { id: 'deliver', title: 'Deliver the verified project.', caption: 'One master. Recorded engineering evidence.', durationFrames: 150, transitionFrames: 24, entities: [{ id: 'app', kind: 'panel', title: 'Build result', body: 'Ready for owner review.', essential: true, rect: { x: 720, y: 210, width: 1080, height: 702 } }, { id: 'service', kind: 'service', label: 'Build service', essential: false, rect: { x: 340, y: 400, width: 240, height: 288 } }], flows: [{ from: 'service', to: 'app', startFrame: 30, endFrame: 110 }] },
] });

test('episode identity comes only from explicit BRIEF metadata/title, with conflicts rejected', () => {
  for (const brief of ['episode_id: qf7', '- **Mã tập:** `qf7`', '| Episode ID | qf7 |', '# qf7 — A story\nReference: qf999', '---\nepisode_id: "qf7"\n---']) assert.equal(parseEpisodeId(brief), 'qf7');
  for (const brief of ['No episode assignment; example qf7', 'Episode ID: QF7', 'Episode ID: qf007', 'Episode ID: qf0', 'Episode ID: qf7\nMã tập: qf8']) assert.throws(() => parseEpisodeId(brief));
});
test('input(1).zip and arbitrary/no-extension names use the exact archive bytes and content manifest', () => {
  const entries: [string, string][] = [['wrapper/BRIEF.md', 'Mã tập: qf7\nBuild Purpose: synthetic-engine-test'], ['wrapper/creative/story.md', 'Read the supplied source.'], ['wrapper/anything.payload', JSON.stringify(planInput())]];
  const selected = archive('input(1).zip', entries); const other = archive('qf999-not-a-production-id', entries);
  const a = inspectPackage(selected); const b = inspectPackage(other);
  assert.equal(a.episodeId, 'qf7'); assert.equal(b.episodeId, 'qf7');
  assert.equal(a.source.path, selected); assert.equal(b.source.path, other);
  assert.equal(a.source.name, 'input(1).zip'); assert.equal(a.source.sha256, b.source.sha256);
  assert.equal(embeddedPlans(a).length, 1); assert.ok(embeddedPlans(a)[0]!.endsWith('anything.payload'));
  assert.equal(selectPlan(a).plan.durationInFrames, 300);
  assert.ok(readFileSync(a.sourceSnapshot).equals(readFileSync(selected)));
});
test('invalid ZIP, ambiguous BRIEF, path traversal, symlinks and Windows name collisions are rejected', () => {
  const invalid = resolve(work, 'input.zip'); writeFileSync(invalid, 'not a ZIP'); assert.throws(() => inspectPackage(invalid), /ZIP/);
  const base: [string, string][] = [['BRIEF.md', 'Episode ID: qf7']];
  for (const [name, entries, message] of [
    ['traversal.zip', [...base, ['../escape.txt', 'x']], /Unsafe/],
    ['drive.zip', [...base, ['C:/escape.txt', 'x']], /Non-portable/],
    ['case.zip', [...base, ['Assets/A.txt', 'a'], ['assets/a.TXT', 'b']], /colliding/],
    ['link.zip', [...base, ['link.txt', 'elsewhere', 0o120777 * 65536]], /Links/],
    ['briefs.zip', [...base, ['other/BRIEF.md', 'Episode ID: qf8']], /exactly one/],
  ] as [string, [string, string, number?][], RegExp][]) assert.throws(() => inspectPackage(archive(name, entries)), message);
});
test('valid creative-only packages need agent authoring, not filename rejection or calendar substitution', () => {
  const selected = archive('creative-only.ZIP', [['BRIEF.md', 'Episode ID: qf7'], ['STORYBOARD.md', 'A supplied technical story, not the calendar fixture.']]);
  const intake = inspectPackage(selected);
  assert.equal(intake.episodeId, 'qf7'); assert.equal(embeddedPlans(intake).length, 0);
  assert.throws(() => selectPlan(intake), /AUTHORING_REQUIRED/);
  const plan = resolve(work, 'agent-authored.json'); writeFileSync(plan, JSON.stringify(planInput()));
  assert.equal(selectPlan(intake, plan).plan.episodeId, 'qf7');
});
test('production plan rejects conflicting identity, second formats, unsupported visuals and unsafe asset references', () => {
  for (const change of [{ episodeId: 'qf8' }, { width: 1080, height: 1920 }, { fps: 60 }]) assert.throws(() => normalizePlan({ ...planInput(), ...change }, 'qf7'));
  const bad = planInput(); bad.scenes[0]!.entities[0]!.kind = 'arbitrary-script';
  assert.throws(() => normalizePlan(bad, 'qf7'), /Unsupported entity/);
  assert.throws(() => normalizePlan({ ...planInput(), assets: [{ id: 'remote', kind: 'image', path: 'https://example.invalid/image.png' }] }, 'qf7'), /relative local path/);
  assert.throws(() => normalizePlan({ ...planInput(), assets: [{ id: 'escape', kind: 'audio', path: '../audio.wav' }] }, 'qf7'), /relative local path/);
});
test('generic plan preserves authored transitions and arbitrary-frame evaluation without scene-content coupling', () => {
  const plan = normalizePlan(planInput(), 'qf7'); const before = JSON.stringify(plan);
  assert.deepEqual(checkPlan(plan), []);
  const expected = new Map([0, 149, 150, 162, 174, 299].map((f) => [f, frameLayout(plan, f)]));
  for (const f of [299, 150, 162, 0, 174, 149]) assert.deepEqual(frameLayout(plan, f), expected.get(f));
  assert.equal(frameLayout(plan, 150).scene.entities[0]!.rect.x, 64);
  assert.equal(frameLayout(plan, 174).scene.entities[0]!.rect.x, 720);
  assert.equal(JSON.stringify(plan), before);
  const tiny = planInput(); tiny.scenes[0]!.entities[0]!.rect = { x: 64, y: 210, width: 300, height: 195 };
  assert.ok(checkPlan(normalizePlan(tiny, 'qf7')).some((i) => i.severity === 'error'));
});
test('busy calendar highlighting does not misrepresent an occupied slot as free', () => {
  const html = renderToStaticMarkup(createElement(CalendarDaySurface, { title: 'Calendar', day: 'Friday', rows: [{ id: 'busy', time: '2 PM', label: 'Booked', available: false }], selectedId: 'busy', checked: true }));
  assert.ok(html.includes('Booked')); assert.ok(!html.includes('✓ Free'));
});
test('shared chat status text is topic-neutral or supplied by the authored story', () => {
  const props = { title: 'Assistant', question: 'Find the document.', answer: 'Document found.', resultLabel: 'Done', submitted: true, checking: true, answered: false, cursorVisible: true, clickPulse: 0 };
  const neutral = renderToStaticMarkup(createElement(ChatSurface, props));
  assert.ok(neutral.includes('Working on request')); assert.ok(!neutral.includes('Checking calendar'));
  const authored = renderToStaticMarkup(createElement(ChatSurface, { ...props, checkingLabel: 'Tra cứu tài liệu' }));
  assert.ok(authored.includes('Tra cứu tài liệu')); assert.ok(!authored.includes('Checking calendar'));
});
test('asset metadata rejects fake local media and external SVG dependencies', () => {
  writeFileSync(resolve(work, 'fake.wav'), 'not an audio stream');
  writeFileSync(resolve(work, 'external.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.invalid/file"/></svg>');
  assert.throws(() => probeAsset({ id: 'fake', path: 'fake.wav', kind: 'audio' }, work), /Unsupported audio/);
  assert.throws(() => probeAsset({ id: 'remote', path: 'external.svg', kind: 'image' }, work), /self-contained/);
});
