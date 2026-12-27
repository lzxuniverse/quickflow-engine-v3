import type { Rect } from '@qf/core';
import { inside } from '@qf/stage';
import { ease, interpolateRect, progress } from '@qf/motion';

export interface BuildAsset { id: string; path: string; kind: 'image' | 'audio' }
interface BaseEntity { id: string; rect: Rect; essential: boolean; focus?: Rect }
export interface ChatEvents { typingStart: number; typingEnd: number; submitted: number; checking: number; answered: number }
export type WorkflowTone = 'neutral' | 'accent' | 'magenta' | 'cyan' | 'success' | 'danger' | 'warning';
export interface CardRow { label: string; value: string; tone?: WorkflowTone | undefined; activeAtFrame?: number | undefined }
export interface CardAction { label: string; tone?: 'neutral' | 'primary' | 'danger' | undefined; activeAtFrame?: number | undefined; clickedAtFrame?: number | undefined }
export interface PipelineNode { id: string; label: string; sublabel?: string | undefined; statusAt?: { frame: number; label: string; tone: WorkflowTone }[] | undefined }
export interface PipelineHop { from: string; to: string; label: string; sublabel?: string | undefined; startFrame: number; endFrame: number; tone: WorkflowTone; blocked?: boolean | undefined }
export interface ChecklistRule { label: string; detail: string; evaluateFrame: number; status: 'pass' | 'fail' | 'pending' }
export type BuildEntity = BaseEntity & (
  | { kind: 'panel'; title: string; body: string }
  | { kind: 'text'; text: string; fontSize: number }
  | { kind: 'service'; label: string }
  | { kind: 'image'; assetId: string }
  | { kind: 'chat'; title: string; question: string; answer: string; resultLabel: string; checkingLabel: string; events: ChatEvents }
  | { kind: 'calendar'; title: string; day: string; rows: { id: string; time: string; label: string; available: boolean }[]; selectedId: string; highlightFrame: number }
  | { kind: 'card'; eyebrow?: string | undefined; title: string; subtitle?: string | undefined; accent?: WorkflowTone | undefined; badge?: { text: string; tone: WorkflowTone; revealFrame?: number | undefined } | undefined; rows?: CardRow[] | undefined; actions?: CardAction[] | undefined; footer?: string | undefined; revealFrame?: number | undefined }
  | { kind: 'pipeline'; title?: string | undefined; nodes: PipelineNode[]; hops: PipelineHop[] }
  | { kind: 'checklist'; title: string; subtitle?: string | undefined; rules: ChecklistRule[]; decision?: { revealFrame: number; label: string; detail: string; tone: 'success' | 'danger' | 'warning' } | undefined }
);
export interface BuildFlow { from: string; to: string; via: string[]; startFrame: number; endFrame: number; color: string }
export interface BuildScene {
  id: string; title: string; caption: string; durationFrames: number; transitionFrames: number;
  entities: BuildEntity[]; flows: BuildFlow[];
}
export interface BuildAudio { assetId: string; startFrame: number; volume: number }
export interface VideoPlan {
  schema: 'quickflow.video.v1'; title: string; episodeId: string;
  width: 1920; height: 1080; fps: 30; durationInFrames: number;
  assets: BuildAsset[]; scenes: BuildScene[]; audio: BuildAudio[];
}
export interface BuildIssue { severity: 'error' | 'warning'; location: string; message: string }

const record = (v: unknown, at: string): Record<string, unknown> => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(`${at}: expected an object`);
  return v as Record<string, unknown>;
};
const text = (v: unknown, at: string): string => {
  if (typeof v !== 'string' || !v.trim() || v.length > 20000) throw new Error(`${at}: nonempty text required (max 20000 characters)`);
  return v;
};
const number = (v: unknown, at: string, minimum = 0): number => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < minimum) throw new Error(`${at}: finite number >= ${minimum} required`);
  return v;
};
const integer = (v: unknown, at: string, minimum = 0): number => {
  const n = number(v, at, minimum); if (!Number.isSafeInteger(n)) throw new Error(`${at}: safe integer required`); return n;
};
const array = (v: unknown, at: string): unknown[] => { if (!Array.isArray(v)) throw new Error(`${at}: array required`); return v; };
function rect(value: unknown, at: string): Rect {
  const r = record(value, at);
  // Negative origins are intentional for selective/offscreen context.
  const coordinate = (v: unknown): number => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${at}: invalid coordinate`); return v; };
  return { x: coordinate(r.x), y: coordinate(r.y), width: number(r.width, `${at}.width`, 0.001), height: number(r.height, `${at}.height`, 0.001) };
}
export function relativeAssetPath(value: string): string {
  if (value.includes('\\') || value.startsWith('/') || value.split('/').some((p) => !p || p === '.' || p === '..') || /[:\x00-\x1f]/.test(value)) throw new Error(`Asset must be a package-relative local path: ${value}`);
  return value;
}
function unique(ids: readonly string[], at: string): void {
  if (new Set(ids).size !== ids.length) throw new Error(`${at}: duplicate IDs`);
}
export function normalizePlan(value: unknown, episodeId: string): VideoPlan {
  const p = record(value, 'plan');
  if (!/^qf[1-9]\d*$/.test(episodeId)) throw new Error('Episode ID must come from a valid BRIEF.md');
  if (p.schema !== 'quickflow.video.v1') throw new Error('Expected content signature schema: quickflow.video.v1');
  if (p.episodeId !== undefined && p.episodeId !== episodeId) throw new Error('Plan episode ID conflicts with BRIEF.md');
  if ((p.width !== undefined && p.width !== 1920) || (p.height !== undefined && p.height !== 1080) || (p.fps !== undefined && p.fps !== 30)) throw new Error('One 1920×1080 / 30 fps master only');
  const assets = array(p.assets ?? [], 'assets').map((v, i): BuildAsset => {
    const a = record(v, `assets[${i}]`);
    if (a.kind !== 'image' && a.kind !== 'audio') throw new Error(`assets[${i}]: unsupported kind`);
    return { id: text(a.id, 'asset.id'), path: relativeAssetPath(text(a.path, 'asset.path')), kind: a.kind };
  });
  unique(assets.map((a) => a.id), 'assets');
  const scenes = array(p.scenes, 'scenes').map((v, i): BuildScene => {
    const s = record(v, `scenes[${i}]`); const durationFrames = integer(s.durationFrames, 'scene.durationFrames', 1);
    const transitionFrames = integer(s.transitionFrames ?? 0, 'scene.transitionFrames');
    if (transitionFrames >= durationFrames || (i === 0 && transitionFrames !== 0)) throw new Error('Transition must fit its scene; first scene cannot transition from missing content');
    const entities = array(s.entities, 'scene.entities').map((raw): BuildEntity => {
      const e = record(raw, 'entity');
      if (e.essential !== undefined && typeof e.essential !== 'boolean') throw new Error('entity.essential must be boolean');
      const base: BaseEntity = { id: text(e.id, 'entity.id'), rect: rect(e.rect, 'entity.rect'), essential: e.essential === true };
      if (e.focus !== undefined) {
        base.focus = rect(e.focus, 'entity.focus');
        if (!inside(base.focus, { x: 0, y: 0, width: 1, height: 1 })) throw new Error('entity.focus must be normalized 0..1 bounds');
      }
      if (['panel', 'chat', 'calendar'].includes(String(e.kind)) && Math.abs(base.rect.height - base.rect.width * 0.65) > 0.01) throw new Error(`${base.id}: UI rect must preserve 1000×650 design aspect`);
      switch (e.kind) {
        case 'panel': return { ...base, kind: 'panel', title: text(e.title, 'panel.title'), body: text(e.body, 'panel.body') };
        case 'text': return { ...base, kind: 'text', text: text(e.text, 'text.text'), fontSize: number(e.fontSize ?? 70, 'text.fontSize', 1) };
        case 'service':
          if (Math.abs(base.rect.height - base.rect.width * 1.2) > 0.01) throw new Error('service rect must preserve 300×360 design aspect');
          return { ...base, kind: 'service', label: text(e.label, 'service.label') };
        case 'image': {
          const assetId = text(e.assetId, 'image.assetId');
          if (!assets.some((a) => a.id === assetId && a.kind === 'image')) throw new Error(`Unknown image asset: ${assetId}`);
          return { ...base, kind: 'image', assetId };
        }
        case 'chat': {
          const rawEvents = record(e.events, 'chat.events');
          const events: ChatEvents = { typingStart: integer(rawEvents.typingStart, 'typingStart'), typingEnd: integer(rawEvents.typingEnd, 'typingEnd'), submitted: integer(rawEvents.submitted, 'submitted'), checking: integer(rawEvents.checking, 'checking'), answered: integer(rawEvents.answered, 'answered') };
          if (!(events.typingStart < events.typingEnd && events.typingEnd <= events.submitted && events.submitted <= events.checking && events.checking <= events.answered && events.answered < durationFrames)) throw new Error('chat.events must be ordered, within the scene');
          return { ...base, kind: 'chat', title: text(e.title, 'chat.title'), question: text(e.question, 'chat.question'), answer: text(e.answer, 'chat.answer'), resultLabel: text(e.resultLabel, 'chat.resultLabel'), checkingLabel: text(e.checkingLabel ?? 'Working on request', 'chat.checkingLabel'), events };
        }
        case 'calendar': {
          const rows = array(e.rows, 'calendar.rows').map((v) => {
            const row = record(v, 'calendar.row'); if (typeof row.available !== 'boolean') throw new Error('calendar.row.available must be boolean');
            return { id: text(row.id, 'row.id'), time: text(row.time, 'row.time'), label: text(row.label, 'row.label'), available: row.available };
          });
          unique(rows.map((r) => r.id), 'calendar.rows');
          const selectedId = text(e.selectedId, 'calendar.selectedId');
          const highlightFrame = integer(e.highlightFrame, 'calendar.highlightFrame');
          if (!rows.length || rows.length > 3 || !rows.some((r) => r.id === selectedId) || highlightFrame >= durationFrames) throw new Error('Calendar needs 1–3 rows, a valid selection and in-range highlight frame');
          return { ...base, kind: 'calendar', title: text(e.title, 'calendar.title'), day: text(e.day, 'calendar.day'), rows, selectedId, highlightFrame };
        }
        case 'card': {
          const tones = new Set(['neutral', 'accent', 'magenta', 'cyan', 'success', 'danger', 'warning']);
          const tone = (v: unknown, at: string): WorkflowTone => { const s = text(v, at); if (!tones.has(s)) throw new Error(`${at}: invalid tone ${s}`); return s as WorkflowTone; };
          const rows = e.rows === undefined ? undefined : array(e.rows, 'card.rows').map((v, idx) => {
            const r = record(v, `card.rows[${idx}]`);
            return { label: text(r.label, 'card.row.label'), value: text(r.value, 'card.row.value'), tone: r.tone === undefined ? undefined : tone(r.tone, 'card.row.tone'), activeAtFrame: r.activeAtFrame === undefined ? undefined : integer(r.activeAtFrame, 'card.row.activeAtFrame') };
          });
          const actions = e.actions === undefined ? undefined : array(e.actions, 'card.actions').map((v, idx) => {
            const a = record(v, `card.actions[${idx}]`);
            const actTone = a.tone === undefined ? undefined : String(a.tone);
            if (actTone !== undefined && !['neutral', 'primary', 'danger'].includes(actTone)) throw new Error(`card.action.tone: invalid ${actTone}`);
            return { label: text(a.label, 'card.action.label'), tone: actTone as 'neutral' | 'primary' | 'danger' | undefined, activeAtFrame: a.activeAtFrame === undefined ? undefined : integer(a.activeAtFrame, 'card.action.activeAtFrame'), clickedAtFrame: a.clickedAtFrame === undefined ? undefined : integer(a.clickedAtFrame, 'card.action.clickedAtFrame') };
          });
          const badge = e.badge === undefined ? undefined : (() => {
            const b = record(e.badge, 'card.badge');
            return { text: text(b.text, 'card.badge.text'), tone: tone(b.tone, 'card.badge.tone'), revealFrame: b.revealFrame === undefined ? undefined : integer(b.revealFrame, 'card.badge.revealFrame') };
          })();
          return { ...base, kind: 'card', eyebrow: e.eyebrow === undefined ? undefined : text(e.eyebrow, 'card.eyebrow'), title: text(e.title, 'card.title'), subtitle: e.subtitle === undefined ? undefined : text(e.subtitle, 'card.subtitle'), accent: e.accent === undefined ? undefined : tone(e.accent, 'card.accent'), badge, rows, actions, footer: e.footer === undefined ? undefined : text(e.footer, 'card.footer'), revealFrame: e.revealFrame === undefined ? undefined : integer(e.revealFrame, 'card.revealFrame') };
        }
        case 'pipeline': {
          const tones = new Set(['neutral', 'accent', 'magenta', 'cyan', 'success', 'danger', 'warning']);
          const tone = (v: unknown, at: string): WorkflowTone => { const s = text(v, at); if (!tones.has(s)) throw new Error(`${at}: invalid tone ${s}`); return s as WorkflowTone; };
          const nodes = array(e.nodes, 'pipeline.nodes').map((v, idx) => {
            const n = record(v, `pipeline.nodes[${idx}]`);
            const statusAt = n.statusAt === undefined ? undefined : array(n.statusAt, 'pipeline.node.statusAt').map((s, si) => {
              const st = record(s, `pipeline.node.statusAt[${si}]`);
              return { frame: integer(st.frame, 'statusAt.frame'), label: text(st.label, 'statusAt.label'), tone: tone(st.tone, 'statusAt.tone') };
            });
            return { id: text(n.id, 'pipeline.node.id'), label: text(n.label, 'pipeline.node.label'), sublabel: n.sublabel === undefined ? undefined : text(n.sublabel, 'pipeline.node.sublabel'), statusAt };
          });
          unique(nodes.map((n) => n.id), 'pipeline.nodes');
          const hops = array(e.hops, 'pipeline.hops').map((v, idx) => {
            const h = record(v, `pipeline.hops[${idx}]`);
            const from = text(h.from, 'hop.from'); const to = text(h.to, 'hop.to');
            if (!nodes.some((n) => n.id === from) || !nodes.some((n) => n.id === to) || from === to) throw new Error('pipeline.hop endpoints must refer to distinct existing nodes');
            const startFrame = integer(h.startFrame, 'hop.startFrame'); const endFrame = integer(h.endFrame, 'hop.endFrame', 1);
            if (endFrame <= startFrame || endFrame > durationFrames) throw new Error('pipeline.hop range is outside scene bounds');
            return { from, to, label: text(h.label, 'hop.label'), sublabel: h.sublabel === undefined ? undefined : text(h.sublabel, 'hop.sublabel'), startFrame, endFrame, tone: tone(h.tone, 'hop.tone'), blocked: h.blocked === true };
          });
          return { ...base, kind: 'pipeline', title: e.title === undefined ? undefined : text(e.title, 'pipeline.title'), nodes, hops };
        }
        case 'checklist': {
          const rules = array(e.rules, 'checklist.rules').map((v, idx) => {
            const r = record(v, `checklist.rules[${idx}]`);
            const status = String(r.status);
            if (!['pass', 'fail', 'pending'].includes(status)) throw new Error(`checklist.rule.status: invalid ${status}`);
            return { label: text(r.label, 'rule.label'), detail: text(r.detail, 'rule.detail'), evaluateFrame: integer(r.evaluateFrame, 'rule.evaluateFrame'), status: status as 'pass' | 'fail' | 'pending' };
          });
          const decision = e.decision === undefined ? undefined : (() => {
            const d = record(e.decision, 'checklist.decision');
            const dtone = String(d.tone);
            if (!['success', 'danger', 'warning'].includes(dtone)) throw new Error(`checklist.decision.tone: invalid ${dtone}`);
            return { revealFrame: integer(d.revealFrame, 'decision.revealFrame'), label: text(d.label, 'decision.label'), detail: text(d.detail, 'decision.detail'), tone: dtone as 'success' | 'danger' | 'warning' };
          })();
          return { ...base, kind: 'checklist', title: text(e.title, 'checklist.title'), subtitle: e.subtitle === undefined ? undefined : text(e.subtitle, 'checklist.subtitle'), rules, decision };
        }
        default: throw new Error(`Unsupported entity kind: ${String(e.kind)}. Author/extend a compatible renderer; never silently substitute the calendar fixture.`);
      }
    });
    if (!entities.length) throw new Error('A scene must contain an authored visual entity');
    unique(entities.map((e) => e.id), 'scene.entities');
    const flows = array(s.flows ?? [], 'scene.flows').map((v): BuildFlow => {
      const f = record(v, 'flow'); const from = text(f.from, 'flow.from'); const to = text(f.to, 'flow.to');
      const via = array(f.via ?? [], 'flow.via').map((id) => text(id, 'flow.via.id'));
      if ([from, ...via, to].some((id) => !entities.some((e) => e.id === id)) || from === to) throw new Error('Flow endpoints/via must refer to distinct existing entities');
      const startFrame = integer(f.startFrame, 'flow.startFrame'); const endFrame = integer(f.endFrame, 'flow.endFrame', 1);
      if (endFrame <= startFrame || endFrame > durationFrames) throw new Error('Flow range is outside scene bounds');
      const color = typeof f.color === 'string' && /^#[a-f0-9]{6}$/i.test(f.color) ? f.color : '#39d9f3';
      return { from, to, via, startFrame, endFrame, color };
    });
    return { id: text(s.id, 'scene.id'), title: text(s.title, 'scene.title'), caption: text(s.caption, 'scene.caption'), durationFrames, transitionFrames, entities, flows };
  });
  if (!scenes.length || scenes.length > 500) throw new Error('Plan requires 1–500 authored scenes');
  unique(scenes.map((s) => s.id), 'scenes');
  const durationInFrames = scenes.reduce((sum, s) => sum + s.durationFrames, 0);
  if (!Number.isSafeInteger(durationInFrames)) throw new Error('Master duration exceeds safe frame arithmetic');
  const audio = array(p.audio ?? [], 'audio').map((v): BuildAudio => {
    const a = record(v, 'audio'); const assetId = text(a.assetId, 'audio.assetId');
    if (!assets.some((asset) => asset.id === assetId && asset.kind === 'audio')) throw new Error(`Unknown audio asset: ${assetId}`);
    const startFrame = integer(a.startFrame, 'audio.startFrame'); const volume = number(a.volume ?? 1, 'audio.volume');
    if (startFrame >= durationInFrames || volume > 1) throw new Error('Audio start/volume is out of bounds');
    return { assetId, startFrame, volume };
  });
  return { schema: 'quickflow.video.v1', title: text(p.title, 'plan.title'), episodeId, width: 1920, height: 1080, fps: 30, durationInFrames, assets, scenes, audio };
}
export function sceneAt(plan: VideoPlan, frame: number): { scene: BuildScene; localFrame: number; index: number } {
  let start = 0;
  for (let index = 0; index < plan.scenes.length; index++) {
    const scene = plan.scenes[index]!;
    if (frame >= start && frame < start + scene.durationFrames) return { scene, localFrame: frame - start, index };
    start += scene.durationFrames;
  }
  throw new Error(`Frame ${frame} outside master timeline`);
}
export function checkPlan(plan: VideoPlan): BuildIssue[] {
  const issues: BuildIssue[] = [];
  for (const scene of plan.scenes) {
    const add = (severity: BuildIssue['severity'], message: string, id = scene.id) => issues.push({ severity, location: id, message });
    if (scene.durationFrames - scene.transitionFrames < 90) add('warning', 'Less than 90 stable frames for this caption/shot; confirm editorial reading time.');
    for (const [label, content] of [['title', scene.title], ['caption', scene.caption]]) if ([...content!].length > 48) add('warning', `Dense ${label}; text-size metadata does not verify actual wrapping.`);
    for (const entity of scene.entities.filter((e) => e.essential)) {
      const bounds = entity.focus ? { x: entity.rect.x + entity.focus.x * entity.rect.width, y: entity.rect.y + entity.focus.y * entity.rect.height, width: entity.focus.width * entity.rect.width, height: entity.focus.height * entity.rect.height } : entity.rect;
      if (!inside(bounds, { x: 60, y: 200, width: 1800, height: 720 })) add('error', 'Essential focus conflicts with safe bounds/header/caption region; author a focus/layout correction.', entity.id);
      const sourceFont = entity.kind === 'text' ? entity.fontSize : ['panel', 'chat', 'calendar'].includes(entity.kind) ? 64 * entity.rect.width / 1000 : undefined;
      if (sourceFont !== undefined && sourceFont * 390 / 1920 < 14) add('error', 'Essential text falls below provisional 14 displayed px at 390px contain width.', entity.id);
      if (entity.kind === 'image') add('warning', 'Image text cannot be certified from geometry; provide readable screen-space explanation.', entity.id);
      if (entity.kind === 'panel' && entity.body.split('\n').reduce((lines, line) => lines + Math.max(1, Math.ceil([...line].length / 23)), 0) > 5) add('warning', 'Dense panel body may wrap/clip; simplify selective detail or author another focus shot. This is an estimate, not measured glyph QA.', entity.id);
      if (entity.kind === 'chat' && ([...entity.question].length > 46 || [...entity.answer].length > 46)) add('warning', 'Dense chat text may wrap/clip; verify selective content and authored focus.', entity.id);
      if (entity.kind === 'chat' && scene.durationFrames - entity.events.answered < 90) add('warning', 'Completed chat answer has less than 90 frames of reading time.', entity.id);
      if (entity.kind === 'calendar' && scene.durationFrames - entity.highlightFrame < 90) add('warning', 'Highlighted calendar result has less than 90 frames of reading time.', entity.id);
    }
  }
  return issues;
}
export function frameLayout(plan: VideoPlan, frame: number): ReturnType<typeof sceneAt> {
  const current = sceneAt(plan, frame);
  if (!current.index || !current.scene.transitionFrames || current.localFrame >= current.scene.transitionFrames) return current;
  const previous = plan.scenes[current.index - 1]!;
  const t = ease(progress(current.localFrame, 0, current.scene.transitionFrames));
  return { ...current, scene: { ...current.scene, entities: current.scene.entities.map((entity) => {
    const from = previous.entities.find((e) => e.id === entity.id && e.kind === entity.kind);
    return from ? { ...entity, rect: interpolateRect(from.rect, entity.rect, t) } : entity;
  }) } };
}
