import { Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { Fragment } from 'react';
import { EntityPlacement, WorldStage } from '@qf/stage/react';
import { ChatSurface, CalendarDaySurface, ContentSurface, WorkflowCardSurface, WorkflowChecklistSurface, WorkflowPipelineSurface } from '@qf/ui-sim/react';
import { evaluateActions } from '@qf/ui-sim';
import { ServiceObject25D } from '@qf/world-3d';
import { DataFlow } from '@qf/flows/react';
import { NarrativeOverlay } from '@qf/narrative';
import { ease, progress } from '@qf/motion';
import { neutralTheme } from '@qf/tokens';
import { frameLayout } from './plan.js';
import type { BuildEntity, VideoPlan } from './plan.js';

function Entity({ entity, frame, plan }: { entity: BuildEntity; frame: number; plan: VideoPlan }) {
  const { rect } = entity;
  if (entity.kind === 'text') return <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height, color: neutralTheme.text, fontSize: entity.fontSize, lineHeight: 1.15, whiteSpace: 'pre-wrap' }}>{entity.text}</div>;
  if (entity.kind === 'image') return <Img src={staticFile(plan.assets.find((a) => a.id === entity.assetId)!.path)} style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height, objectFit: 'contain' }} />;
  if (entity.kind === 'service') return <EntityPlacement rect={rect} designWidth={300} designHeight={360}><ServiceObject25D label={entity.label} active={true} pulse={(Math.sin(frame / 7) + 1) / 2} /></EntityPlacement>;
  if (entity.kind === 'card') {
    const enter = entity.revealFrame === undefined ? 1 : ease(progress(frame, entity.revealFrame, entity.revealFrame + 16));
    const badgeVisible = !entity.badge ? undefined : entity.badge.revealFrame === undefined || frame >= entity.badge.revealFrame ? { text: entity.badge.text, tone: entity.badge.tone } : undefined;
    return <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height, opacity: enter, transform: `translateY(${(1 - enter) * 18}px)` }}>
      <WorkflowCardSurface width={rect.width} height={rect.height} eyebrow={entity.eyebrow} title={entity.title} subtitle={entity.subtitle} accent={entity.accent} badge={badgeVisible} rows={entity.rows?.map((r) => ({ label: r.label, value: r.value, tone: r.tone, active: r.activeAtFrame !== undefined && frame >= r.activeAtFrame }))} actions={entity.actions?.map((a) => ({ label: a.label, tone: a.tone, active: a.activeAtFrame !== undefined && frame >= a.activeAtFrame, clicked: a.clickedAtFrame !== undefined && frame >= a.clickedAtFrame && frame < a.clickedAtFrame + 12 }))} footer={entity.footer} />
    </div>;
  }
  if (entity.kind === 'pipeline') {
    return <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height }}>
      <WorkflowPipelineSurface width={rect.width} height={rect.height} title={entity.title} nodes={entity.nodes.map((n) => {
        const latest = n.statusAt?.filter((s) => frame >= s.frame).at(-1);
        return { id: n.id, label: n.label, sublabel: n.sublabel, status: latest ? { label: latest.label, tone: latest.tone } : undefined };
      })} hops={entity.hops.map((h) => ({ from: h.from, to: h.to, label: h.label, sublabel: h.sublabel, active: frame >= h.startFrame && frame < h.endFrame, completed: frame >= h.endFrame, blocked: h.blocked, tone: h.tone, progress: progress(frame, h.startFrame, h.endFrame) }))} />
    </div>;
  }
  if (entity.kind === 'checklist') {
    return <div style={{ position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height }}>
      <WorkflowChecklistSurface width={rect.width} height={rect.height} title={entity.title} subtitle={entity.subtitle} rules={entity.rules.map((r) => ({ label: r.label, detail: r.detail, status: frame >= r.evaluateFrame ? r.status : 'pending', active: frame >= r.evaluateFrame && frame < r.evaluateFrame + 45 }))} decision={entity.decision ? { visible: frame >= entity.decision.revealFrame, label: entity.decision.label, detail: entity.decision.detail, tone: entity.decision.tone } : undefined} />
    </div>;
  }
  return <EntityPlacement rect={rect} designWidth={1000} designHeight={650}>
    {entity.kind === 'panel' ? <ContentSurface title={entity.title} body={entity.body} /> : entity.kind === 'calendar' ? <CalendarDaySurface title={entity.title} day={entity.day} rows={entity.rows} selectedId={entity.selectedId} checked={frame >= entity.highlightFrame} /> : (() => {
      const e = entity.events;
      const typed = evaluateActions({ initial: { text: '' }, actions: [{ id: entity.id, eventId: entity.id, kind: 'type', field: 'text', text: entity.question, startFrame: e.typingStart, endFrame: e.typingEnd }] }, frame).text;
      return <ChatSurface title={entity.title} question={typed} answer={entity.answer} resultLabel={entity.resultLabel} checkingLabel={entity.checkingLabel} submitted={frame >= e.submitted} checking={frame >= e.checking && frame < e.answered} answered={frame >= e.answered} cursorVisible={Math.floor(frame / 12) % 2 === 0} clickPulse={frame >= e.submitted - 10 && frame < e.submitted ? Math.sin(progress(frame, e.submitted - 10, e.submitted) * Math.PI) : 0} />;
    })()}
  </EntityPlacement>;
}
export function PackageVideo({ plan }: { plan: VideoPlan }) {
  const frame = useCurrentFrame(); const current = frameLayout(plan, frame);
  const { scene, localFrame } = current;
  return <WorldStage width={plan.width} height={plan.height}>
    {scene.flows.map((flow, index) => <DataFlow key={`${scene.id}-${index}`} points={[flow.from, ...flow.via, flow.to].map((id) => { const rect = scene.entities.find((e) => e.id === id)!.rect; return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; })} color={flow.color} active={localFrame >= flow.startFrame && localFrame < flow.endFrame} progress={progress(localFrame, flow.startFrame, flow.endFrame)} width={plan.width} height={plan.height} label={`${flow.from} → ${flow.to}`} />)}
    {scene.entities.map((entity) => <Fragment key={`${scene.id}-${entity.id}`}><Entity entity={entity} frame={localFrame} plan={plan} /></Fragment>)}
    <NarrativeOverlay title={scene.title} caption={scene.caption} step={current.index + 1} total={plan.scenes.length} width={plan.width} height={plan.height} progress={progress(frame, 0, Math.max(1, plan.durationInFrames - 1))} />
    {plan.audio.map((audio, index) => <Sequence key={index} from={audio.startFrame} layout="none"><Audio src={staticFile(plan.assets.find((a) => a.id === audio.assetId)!.path)} volume={audio.volume} /></Sequence>)}
  </WorldStage>;
}
