import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { ESLint } from 'eslint';
import { compileSceneTimeline, resolveLayout } from '@qf/composer';
import type { ActionTrack, AuthoredBeat } from '@qf/core';
import { pointOnPolyline } from '@qf/flows';
import { contain, inside, projectFocus } from '@qf/stage';
import { evaluateActions, resolveFocus, chatRegions, calendarRowBounds } from '@qf/ui-sim';
import { uiMetrics } from '@qf/tokens';
import { actionTrack, events, fixture, stateAt, timeline } from '../apps/studio/fixtures/calendar-workflow/story.js';
import { master, layoutAt, focusAt, routeAt, uiTransform } from '../apps/studio/fixtures/calendar-workflow/shots.js';
import { resolvePreviewMode } from '../apps/studio/src/preview-mode.js';
import { RemotionRoot } from '../apps/studio/src/Root.js';

test('fixed-duration timeline is 900 frames; fractional boundaries and intended overlaps are preserved', () => {
  assert.equal(timeline.durationInFrames, 900);
  assert.deepEqual(timeline.beats.map((b) => [b.startFrame, b.endFrame]), [[0, 180], [180, 360], [360, 540], [540, 690], [690, 900]]);
  const fractional = compileSceneTimeline([{ id: 'a', durationSec: 0.11 }, { id: 'b', durationSec: 0.11 }, { id: 'c', durationSec: 0.11 }], 30);
  assert.deepEqual(fractional.beats.map((b) => [b.startFrame, b.endFrame]), [[0, 3], [3, 7], [7, 10]]);
  const overlap = compileSceneTimeline([{ id: 'a', durationSec: 2, transitionOverlapSec: 0.5 }, { id: 'b', durationSec: 2 }], 30);
  assert.deepEqual(overlap.beats.map((b) => [b.startFrame, b.endFrame]), [[0, 60], [45, 105]]);
});
test('invalid and ambiguous timeline inputs fail explicitly instead of clamping', () => {
  for (const durationSec of [0, -1, Number.NaN, 0.001]) assert.throws(() => compileSceneTimeline([{ id: 'bad', durationSec }], 30));
  assert.throws(() => compileSceneTimeline([{ id: 'a', durationSec: 2, transitionOverlapSec: 1 }], 30), /overlap/);
  assert.throws(() => compileSceneTimeline([{ id: 'a', durationSec: 2 }, { id: 'a', durationSec: 2 }], 30), /Duplicate/);
  assert.throws(() => compileSceneTimeline([{ id: 'a', durationSec: 1, cueId: 'missing' } as unknown as AuthoredBeat], 30), /cue alignment/);
  assert.throws(() => compileSceneTimeline([{ id: 'a' } as AuthoredBeat], 30), /duration/);
});
test('all shared state is arbitrary-frame deterministic, including reverse seeks and event boundaries', () => {
  const before = JSON.stringify(actionTrack);
  const frames = [0, 24, 125, 126, 149, 150, 180, 359, 450, 539, 540, 689, 690, 899];
  const expected = new Map(frames.map((frame) => [frame, stateAt(frame)]));
  for (const frame of [...frames].reverse().concat([690, 24, 899, 150, 0])) assert.deepEqual(stateAt(frame), expected.get(frame));
  assert.equal(stateAt(events.typed).question, fixture.question);
  assert.equal(stateAt(events.submitted - 1).submitted, false);
  assert.equal(stateAt(events.submitted).submitted, true);
  assert.equal(stateAt(events.calendarFree - 1).checked, false);
  assert.equal(stateAt(events.calendarFree).checked, true);
  assert.equal(stateAt(events.answered - 1).answered, false);
  assert.equal(stateAt(events.answered).answered, true);
  assert.equal(stateAt(events.answered).checking, false);
  assert.equal(before, JSON.stringify(actionTrack));
});
test('typing never splits a Unicode grapheme', () => {
  const track: ActionTrack<{ text: string }> = { initial: { text: '' }, actions: [{ id: 'type', eventId: 'unicode', kind: 'type', field: 'text', text: 'A👩🏽‍💻é', startFrame: 0, endFrame: 3 }] };
  assert.equal(evaluateActions(track, 2).text, 'A👩🏽‍💻');
  assert.equal(evaluateActions(track, 3).text, 'A👩🏽‍💻é');
});
test('sole master covers every frame and keeps essential focus in bounds without gating peripheral detail', () => {
  assert.deepEqual(master.shots.map((s) => s.eventId), timeline.beats.map((b) => b.id));
  const bounds = { x: 60, y: 40, width: 1800, height: 1000 };
  for (let frame = 0; frame < 900; frame++) {
    const layout = layoutAt(frame);
    for (const rect of Object.values(layout)) assert.ok(Object.values(rect).every(Number.isFinite) && rect.width > 0 && rect.height > 0);
    const focus = focusAt(frame);
    const local = focus === 'calendar' ? calendarRowBounds(1) : frame >= events.answered ? chatRegions.answer : chatRegions.question;
    const region = resolveFocus('primary', local, { x: 0, y: 0, width: 1000, height: 650 });
    const projected = projectFocus(region, { width: 1000, height: 650 }, uiTransform(layout[focus]));
    assert.ok(inside(projected, layout[focus]), `${frame}: focus stays on surface`);
    assert.ok(inside(projected, bounds), `${frame}: essential focus remains safe`);
  }
});
test('author overrides win over shot and assisted layouts; original data stays immutable', () => {
  const override = { x: 80, y: 100, width: 1000, height: 650 };
  const before = JSON.stringify(master);
  const result = resolveLayout(master, 380, { chat: override }, { chat: { ...override, width: 10 } });
  assert.deepEqual(result.chat, override);
  assert.equal(before, JSON.stringify(master));
});
test('focus projection applies scroll, clipping and the exact render transform', () => {
  const focus = resolveFocus('line', { x: 10, y: 180, width: 100, height: 80 }, { x: 0, y: 0, width: 200, height: 200 }, 50);
  assert.deepEqual(focus.bounds, { x: 0.05, y: 0.65, width: 0.5, height: 0.35 });
  assert.deepEqual(projectFocus(focus, { width: 200, height: 200 }, { x: 30, y: 40, scale: 2 }), { x: 50, y: 300, width: 200, height: 140 });
  assert.equal(resolveFocus('hidden', { x: 10, y: 500, width: 100, height: 10 }, { x: 0, y: 0, width: 200, height: 200 }).visibility, 'clipped');
});
test('request and response traverse the same anchors in opposite directions', () => {
  for (const frame of [240, 600]) {
    const route = routeAt(frame); const reverse = [...route].reverse();
    assert.deepEqual(pointOnPolyline(route, 0).point, route[0]);
    assert.deepEqual(pointOnPolyline(route, 1).point, route.at(-1));
    assert.deepEqual(pointOnPolyline(reverse, 0).point, route.at(-1));
    assert.deepEqual(pointOnPolyline(reverse, 1).point, route[0]);
    assert.ok(events.request < events.calendarRead && events.calendarFree < events.response && events.response < events.answered);
  }
});
test('one master has complete contain viewing and provisional essential-text floors across device conditions', () => {
  const conditions = [
    ['desktop', 1920, 1080, 1920, 1080],
    ['tablet', 1024, 768, 1024, 576],
    ['landscape-phone', 844, 390, 693.3333333333334, 390],
    ['portrait-phone', 390, 844, 390, 219.375],
  ] as const;
  for (const [name, width, height, videoWidth, videoHeight] of conditions) {
    const viewport = { x: 0, y: 0, width, height };
    const display = contain(master, viewport);
    assert.ok(Math.abs(display.width - videoWidth) < 0.001 && Math.abs(display.height - videoHeight) < 0.001);
    assert.ok(inside(display, viewport), `${name}: complete master fits viewport`);
    const displayScale = display.width / master.width;
    for (const shot of master.shots) {
      const holdStart = shot.startFrame + shot.transitionFrames;
      assert.ok(shot.endFrame - holdStart >= 60, `${shot.id} dwell`);
      for (const frame of [holdStart, shot.endFrame - 1]) {
        const layout = layoutAt(frame);
        const focusedFont = shot.focus === 'calendar' ? uiMetrics.rowFont : uiMetrics.bodyFont;
        assert.ok(focusedFont * layout[shot.focus].width / 1000 * displayScale >= 14, `${name}/${shot.id} primary font`);
        assert.ok(uiMetrics.captionFont * displayScale >= 14, `${name}/${shot.id} caption font`);
        assert.ok(uiMetrics.headlineFont * displayScale >= 14, `${name}/${shot.id} headline font`);
        const captionTop = master.height - 72 - uiMetrics.captionFont * 1.17;
        assert.ok(layout[shot.focus].y + layout[shot.focus].height < captionTop, `${shot.id}: primary panel does not cover caption`);
      }
    }
  }
});
test('essential completed information has explicit reading time after typing and focus changes', () => {
  const calendarStart = master.shots.find((s) => s.eventId === 'calendar')!.startFrame;
  const answerShot = master.shots.find((s) => s.eventId === 'answer')!;
  const questionWindow = calendarStart - events.typed;
  const calendarWindow = answerShot.startFrame - events.calendarFree;
  const answerWindow = fixture.durationInFrames - Math.max(events.answered, answerShot.startFrame + answerShot.transitionFrames);
  assert.ok(questionWindow >= 90); assert.ok(calendarWindow >= 90); assert.ok(answerWindow >= 90);
});
test('sole registration stays 16:9 and phone development mode cannot enter render or non-Studio outputs', () => {
  const registered = RemotionRoot();
  assert.equal(registered.props.id, 'CalendarWorkflow-16x9');
  assert.equal(registered.props.width, 1920); assert.equal(registered.props.height, 1080);
  // Studio may persist the owner's last development preview choice in defaultProps.
  assert.ok(['master', 'phone390'].includes(registered.props.defaultProps.previewMode));
  assert.equal(resolvePreviewMode('phone390', { isStudio: true, isRendering: false }), 'phone390');
  assert.equal(resolvePreviewMode('phone390', { isStudio: true, isRendering: true }), 'master');
  assert.equal(resolvePreviewMode('phone390', { isStudio: false, isRendering: true }), 'master');
  assert.equal(resolvePreviewMode('phone390', { isStudio: false, isRendering: false }), 'master');
});
test('pure entries import with framework runtimes explicitly blocked; no 3D stack installed', () => {
  const script = `import {registerHooks} from 'node:module'; registerHooks({resolve(s,c,n){if(/^(react|react-dom|remotion|three|@react-three|@remotion)(\\/|$)/.test(s))throw Error('blocked '+s);return n(s,c)}}); for(const p of ['@qf/core','@qf/tokens','@qf/motion','@qf/stage','@qf/ui-sim','@qf/flows','@qf/composer']) await import(p);`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: process.cwd(), encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const require = createRequire(import.meta.url);
  for (const name of ['three', '@react-three/fiber', '@remotion/three']) assert.throws(() => require.resolve(name), /Cannot find module/);
});
test('negative fixtures reject sibling, tooling, private, framework leaks and nondeterminism', async () => {
  const eslint = new ESLint({ cwd: process.cwd() });
  const cases = [
    ['ui-sim', "import {DataFlow} from '@qf/flows/react'; export {DataFlow};"],
    ['composer', "export * from '../../../apps/studio/src/Root.js';"],
    ['core', "import {useState} from 'react'; export {useState};"],
    ['ui-sim', "export * from '@qf/ui-sim/src/private';"],
    ['stage', "export * from '@remotion/three';"],
    ['motion', 'export const value = Math.random();'],
  ];
  for (const [pkg, code] of cases) {
    const result = await eslint.lintText(code!, { filePath: resolve(`packages/${pkg}/src/negative-fixture.ts`) });
    assert.ok(result[0]!.messages.some((m) => m.ruleId === 'qf/boundaries' || m.ruleId === 'no-restricted-syntax'), `${pkg}: ${code}`);
  }
});
test('approved reference remains trackable by Git', () => {
  const result = spawnSync('git', ['check-ignore', 'references/QuickFlow_V3_Visual_Proof.mp4'], { encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout + result.stderr);
});
