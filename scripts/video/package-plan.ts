import { openSync, readSync, closeSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Intake } from './intake.js';
import { normalizePlan } from '../../apps/studio/production/plan.js';
import type { VideoPlan } from '../../apps/studio/production/plan.js';

export function embeddedPlans(intake: Intake): string[] {
  const matches: string[] = [];
  for (const file of intake.files) {
    if (file.size > 16 * 1024 * 1024) continue;
    const absolute = resolve(intake.packageRoot, file.path);
    const fd = openSync(absolute, 'r'); const prefix = Buffer.alloc(1024);
    let bytes: number; try { bytes = readSync(fd, prefix, 0, prefix.length, 0); } finally { closeSync(fd); }
    if (!prefix.subarray(0, bytes).toString('utf8').replace(/^\uFEFF/, '').trimStart().startsWith('{')) continue;
    const content = readFileSync(absolute, 'utf8').replace(/^\uFEFF/, '');
    let parsed: unknown;
    try { parsed = JSON.parse(content); } catch {
      if (content.includes('quickflow.video.')) throw new Error(`Malformed video plan JSON: ${file.path}`);
      continue;
    }
    const schema = parsed && typeof parsed === 'object' && 'schema' in parsed ? parsed.schema : undefined;
    if (typeof schema === 'string' && schema.startsWith('quickflow.video.')) {
      if (schema !== 'quickflow.video.v1') throw new Error(`Unsupported plan content schema ${schema}: ${file.path}`);
      matches.push(absolute);
    }
  }
  return matches;
}
export function selectPlan(intake: Intake, override?: string): { plan: VideoPlan; source: string } {
  const candidates = override ? [resolve(override)] : embeddedPlans(intake);
  if (candidates.length !== 1) throw new Error(candidates.length ? 'Multiple authored plans: select the intended one with --plan; do not guess.' : 'AUTHORING_REQUIRED: package intake is valid. Read its creative documents, author the supplied story into quickflow.video.v1, then rerun with --plan. Do not ask the owner to write JSON.');
  const source = candidates[0]!;
  return { plan: normalizePlan(JSON.parse(readFileSync(source, 'utf8').replace(/^\uFEFF/, '')), intake.episodeId), source };
}
