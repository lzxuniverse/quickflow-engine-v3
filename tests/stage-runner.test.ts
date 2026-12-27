import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { StageFailure, StageRunner } from '../scripts/video/stage-runner.js';
import { parseEpisodeId } from '../scripts/video/intake.js';

const repository = process.cwd(); const testRoot = resolve('out/test-runs'); mkdirSync(testRoot, { recursive: true });
const worker = resolve('tests/helpers/stage-test-worker.mjs');
function runner() { return new StageRunner(mkdtempSync(resolve(testRoot, 'stages-')), repository, { key: 'test-request', engineHash: 'test-engine', episodeId: 'qf5', status: 'building' }); }

test('uppercase episode typography in a brief title canonicalizes without assigning a new number', () => {
  assert.equal(parseEpisodeId('# QF5 — Who Lets AI Refund Your Order?'), 'qf5');
  assert.equal(parseEpisodeId('# QF5 — Title\nepisode_id: qf5'), 'qf5');
  assert.throws(() => parseEpisodeId('# QF5 — Title\nepisode_id: qf6'), /unambiguous/);
});
test('stage success records live log, structured result and an integrity-validated reusable checkpoint', async () => {
  const r = runner(); const data = await r.run<{ artifact: string }>('validate-authored-plan', 'Validate test plan', 'v1', { mode: 'pass' }, 10000, worker);
  const stage = r.report.stages[0]!; const started = stage.startedAt;
  assert.equal(stage.status, 'passed'); assert.equal(r.report.lastCompletedStage, 'validate-authored-plan');
  assert.match(readFileSync(stage.logPath, 'utf8'), /START|Fixture operation completed/);
  assert.equal(JSON.parse(readFileSync(stage.resultPath, 'utf8')).status, 'passed');
  assert.deepEqual(await r.run('validate-authored-plan', 'Validate test plan', 'v1', { mode: 'pass' }, 10000, worker), data);
  assert.equal(r.report.stages[0]!.startedAt, started); assert.equal(r.report.stages[0]!.reusedCount, 1);
  writeFileSync(data.artifact, 'owner-edited');
  const next = await r.run<{ artifact: string }>('validate-authored-plan', 'Validate test plan', 'v1', { mode: 'pass' }, 10000, worker);
  assert.notEqual(next.artifact, data.artifact); assert.equal(readFileSync(data.artifact, 'utf8'), 'owner-edited');
  assert.equal(r.report.history[0]!.attempt, 1);
});
test('explicit validation failure preserves the last completed step and resumes only failed work', async () => {
  const r = runner(); await r.run('package-intake', 'Intake', 'input', { mode: 'pass' }, 10000, worker);
  const first = r.report.stages[0]!.startedAt;
  await assert.rejects(r.run('validate-authored-plan', 'Validate plan', 'plan', { mode: 'error' }, 10000, worker), (error: unknown) => error instanceof StageFailure && error.stage.error?.code === 'FIXTURE_INVALID_PLAN');
  assert.equal(r.report.lastCompletedStage, 'package-intake'); assert.equal(r.report.status, 'failed');
  const resumed = new StageRunner(r.root, repository, { key: 'test-request', engineHash: 'test-engine', episodeId: 'qf5', status: 'building' });
  await resumed.run('package-intake', 'Intake', 'input', { mode: 'pass' }, 10000, worker);
  assert.equal(resumed.report.stages[0]!.startedAt, first);
  await resumed.run('validate-authored-plan', 'Validate plan', 'plan', { mode: 'pass' }, 10000, worker);
  assert.equal(resumed.report.stages.find((s) => s.name === 'validate-authored-plan')!.attempt, 2);
  assert.equal(resumed.report.blocker, undefined);
});
test('hard deadline terminates a blocked worker and leaves a resumable timeout result', async () => {
  const r = runner(); await r.run('package-intake', 'Intake', 'input', { mode: 'pass' }, 10000, worker);
  const start = performance.now();
  await assert.rejects(r.run('validate-authored-plan', 'Validate blocked plan', 'same-plan', { mode: 'hang' }, 2000, worker), (error: unknown) => error instanceof StageFailure && error.stage.status === 'timed-out' && error.stage.error?.code === 'STAGE_TIMEOUT');
  assert.ok(performance.now() - start < 10000);
  const stage = r.report.stages.find((s) => s.name === 'validate-authored-plan')!;
  assert.match(readFileSync(stage.logPath, 'utf8'), /FIXTURE_HANG_STARTED/);
  const result = JSON.parse(readFileSync(stage.resultPath, 'utf8')) as { error: { details: { workerClosed: boolean } } };
  assert.equal(result.error.details.workerClosed, true);
  assert.equal(r.report.lastCompletedStage, 'package-intake');
  await r.run('validate-authored-plan', 'Validate resumed plan', 'same-plan', { mode: 'pass' }, 10000, worker);
  assert.equal(r.report.history.at(-1)!.status, 'timed-out');
});
