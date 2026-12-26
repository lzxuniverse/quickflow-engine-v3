import { spawnSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, readSync, realpathSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import type { BuildAsset } from '../../apps/studio/production/plan.js';

export interface ProbedAsset { id: string; originalPath: string; absolute: string; kind: 'image' | 'audio'; extension: string; durationSeconds?: number }
export function probeAsset(asset: BuildAsset, packageRoot: string): ProbedAsset {
  const absolute = realpathSync(resolve(packageRoot, asset.path));
  const root = realpathSync(packageRoot);
  if (!absolute.startsWith(root + sep)) throw new Error(`Asset escapes package: ${asset.path}`);
  const fd = openSync(absolute, 'r'); const header = Buffer.alloc(4096);
  let bytes: number; try { bytes = readSync(fd, header, 0, header.length, 0); } finally { closeSync(fd); }
  const h = header.subarray(0, bytes); const prefix = h.toString('utf8').trimStart();
  if (asset.kind === 'image' && (prefix.startsWith('<svg') || prefix.startsWith('<?xml'))) {
    if (statSync(absolute).size > 2 * 1024 * 1024) throw new Error(`SVG exceeds the documented self-contained image limit: ${asset.path}`);
    const svg = readFileSync(absolute, 'utf8');
    if (svg.length > 2 * 1024 * 1024 || !/<svg\b/i.test(svg) || /<!DOCTYPE|<!ENTITY|<script\b|<foreignObject\b|@import|url\(\s*(?!#)|\bon\w+\s*=|(?:href|xlink:href)\s*=\s*["'](?!#)/i.test(svg)) throw new Error(`SVG must be self-contained without scripts/external references: ${asset.path}`);
    return { id: asset.id, originalPath: asset.path, absolute, kind: asset.kind, extension: '.svg' };
  }
  const png = h.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpeg = h[0] === 255 && h[1] === 216 && h[2] === 255;
  const webp = h.subarray(0, 4).toString() === 'RIFF' && h.subarray(8, 12).toString() === 'WEBP';
  if (asset.kind === 'image' && !(png || jpeg || webp)) throw new Error(`Unsupported image bytes: ${asset.path}; author a compatible still-image asset, not an arbitrary URL/script.`);
  if (png && h.includes(Buffer.from('acTL')) || webp && h.includes(Buffer.from('ANIM'))) throw new Error(`Animated image requires a deterministic media adapter: ${asset.path}`);
  const audioMagic = h.subarray(0, 3).toString() === 'ID3' || h.subarray(0, 4).toString() === 'fLaC' || h.subarray(0, 4).toString() === 'OggS' || h.subarray(0, 4).toString() === 'RIFF' || h.subarray(4, 8).toString() === 'ftyp' || h[0] === 255 && (h[1]! & 0xe0) === 0xe0;
  if (asset.kind === 'audio' && !audioMagic) throw new Error(`Unsupported audio bytes: ${asset.path}; local media required, no playlist/URL.`);
  const probe = spawnSync('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file,pipe', '-show_entries', 'format=duration,format_name:stream=codec_type,width,height', '-of', 'json', '-i', absolute], { encoding: 'utf8', shell: false, timeout: 30000, maxBuffer: 2 * 1024 * 1024 });
  if (probe.error || probe.status !== 0) throw new Error(`Asset metadata check failed for ${asset.path}: ${probe.error?.message ?? probe.stderr}`);
  const data = JSON.parse(probe.stdout) as { streams?: { codec_type: string; width?: number; height?: number }[]; format?: { duration?: string; format_name?: string } };
  if (asset.kind === 'image') {
    if (!data.streams?.some((s) => s.codec_type === 'video' && s.width! > 0 && s.height! > 0)) throw new Error(`Image cannot be decoded: ${asset.path}`);
    return { id: asset.id, originalPath: asset.path, absolute, kind: asset.kind, extension: png ? '.png' : jpeg ? '.jpg' : '.webp' };
  }
  const durationSeconds = Number(data.format?.duration);
  if (!data.streams?.some((s) => s.codec_type === 'audio') || !Number.isFinite(durationSeconds) || durationSeconds <= 0) throw new Error(`Audio duration/stream missing: ${asset.path}`);
  const formats = data.format?.format_name ?? '';
  const extension = formats.includes('wav') ? '.wav' : formats.includes('mp3') ? '.mp3' : formats.includes('flac') ? '.flac' : formats.includes('ogg') ? '.ogg' : formats.includes('aac') ? '.aac' : formats.includes('mp4') || formats.includes('m4a') || formats.includes('mov') ? '.m4a' : undefined;
  if (!extension) throw new Error(`No supported browser audio container: ${asset.path} (${formats})`);
  return { id: asset.id, originalPath: asset.path, absolute, kind: asset.kind, extension, durationSeconds };
}
