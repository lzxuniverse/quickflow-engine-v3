import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

export const digest = (data: string | Buffer): string => createHash('sha256').update(data).digest('hex');
export function fileDigest(path: string): string {
  const hash = createHash('sha256'); const fd = openSync(path, 'r'); const buffer = Buffer.allocUnsafe(1024 * 1024);
  try { let bytes: number; while ((bytes = readSync(fd, buffer, 0, buffer.length, null)) > 0) hash.update(buffer.subarray(0, bytes)); } finally { closeSync(fd); }
  return hash.digest('hex');
}
export function files(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    if (['node_modules', 'dist', '__pycache__'].includes(entry.name)) return [];
    const path = resolve(folder, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink: ${path}`);
    return entry.isDirectory() ? files(path) : entry.isFile() ? [path] : [];
  });
}
export function engineFingerprint(root: string): string {
  const source = ['AGENTS.md', 'package.json', 'package-lock.json', 'tsconfig.base.json', 'tsconfig.check.json', 'tsconfig.json', 'eslint.config.mjs', 'remotion.config.ts'].map((p) => resolve(root, p));
  for (const folder of ['packages', 'apps/studio/production', 'apps/studio/src', 'scripts', 'tests']) source.push(...files(resolve(root, folder)));
  return digest(source.sort().map((p) => `${relative(root, p)}:${fileDigest(p)}`).join('\n'));
}
export function within(path: string, root: string): boolean {
  const rel = relative(resolve(root), resolve(path));
  return rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel);
}
export function safeOutput(path: string, repository: string): string {
  const absolute = resolve(path); const allowed = resolve(repository, 'out');
  if (!within(absolute, allowed) || (existsSync(absolute) && !within(realpathSync(absolute), realpathSync(allowed)))) throw new Error(`Checkpoint path escapes repository output: ${absolute}`);
  return absolute;
}
export const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')) as T;
export const ps = (value: string): string => `'${value.replaceAll("'", "''")}'`;
