import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';

export interface Intake {
  source: { path: string; name: string; sha256: string; size: number };
  sourceSnapshot: string;
  packageRoot: string;
  briefPath: string;
  files: { path: string; size: number; sha256: string }[];
  episodeId: string;
}
export function assertRepository(): string {
  const root = realpathSync(process.cwd());
  if (root.toLowerCase() !== 'e:\\media\\quickflow-engine-v3') throw new Error(`Wrong active repository: ${root}`);
  return root;
}
export function parseEpisodeId(brief: string): string {
  const candidates: string[] = [];
  for (const raw of brief.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.replace(/[`*]/g, '').trim();
    const field = /^(?:[-|]\s*)?(?:episode[_ -]?id|production[_ -]?id|episode|mã\s*tập|ma\s*tap|id\s*tập)\s*[:=|]\s*["']?([^\s"'|]+)["']?(?:\s*\|)?\s*$/i.exec(line);
    const heading = /^#{1,2}\s+(qf\d+)(?:\s|$|[—–:])/i.exec(line);
    if (field) candidates.push(field[1]!);
    // Heading typography may use QF5; canonical production paths remain lowercase qf5.
    else if (heading) candidates.push(heading[1]!.toLowerCase());
  }
  const ids = [...new Set(candidates)];
  if (ids.length !== 1) throw new Error(`BRIEF.md must declare one unambiguous episode ID; found ${ids.length}. Do not infer an ID from the attachment name.`);
  if (!/^qf[1-9]\d*$/.test(ids[0]!)) throw new Error(`BRIEF.md episode ID must be lowercase qf plus an unpadded positive number: ${ids[0]}`);
  return ids[0]!;
}
export function inspectPackage(input: string): Intake {
  const root = assertRepository();
  const result = spawnSync(process.env.QUICKFLOW_PYTHON ?? 'python', ['-X', 'utf8', resolve(root, 'scripts/video/extract_package.py'), resolve(input)], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, shell: false });
  if (result.error) throw new Error(`Python intake dependency unavailable: ${result.error.message}`);
  let parsed: Intake & { error?: string };
  try { parsed = JSON.parse(result.stdout) as typeof parsed; } catch { throw new Error(`Intake failed: ${result.stderr || result.stdout}`); }
  if (result.status !== 0 || parsed.error) throw new Error(parsed.error ?? result.stderr);
  parsed.episodeId = parseEpisodeId(readFileSync(parsed.briefPath, 'utf8'));
  return parsed;
}
export function option(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith('--') || args.lastIndexOf(name) !== index) throw new Error(`${name} requires exactly one value`);
  return value;
}
