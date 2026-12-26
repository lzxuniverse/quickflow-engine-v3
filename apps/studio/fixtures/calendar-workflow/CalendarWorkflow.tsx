import { useCurrentFrame } from 'remotion';
import { renderRegistry, shotAt } from '@qf/composer';
import { progress } from '@qf/motion';
import { neutralTheme as theme, uiMetrics } from '@qf/tokens';
import { EntityPlacement, SafeZoneGuide, WorldStage } from '@qf/stage/react';
import { ChatSurface, CalendarDaySurface } from '@qf/ui-sim/react';
import { ServiceObject25D } from '@qf/world-3d';
import { DataFlow } from '@qf/flows/react';
import { NarrativeOverlay } from '@qf/narrative';
import { fixture, chapters, events, stateAt } from './story.js';
import { layoutAt, routeAt, master } from './shots.js';

export interface WorkflowProps extends Record<string, unknown> { showGuides: boolean }
export function CalendarWorkflow({ showGuides }: WorkflowProps) {
  const frame = useCurrentFrame(); const layout = layoutAt(frame);
  const shot = shotAt(master, frame); const state = stateAt(frame); const points = routeAt(frame);
  const index = chapters.findIndex((chapter) => chapter.id === shot.eventId); const chapter = chapters[index]!;
  const request = frame >= events.request && frame < events.calendarRead;
  const response = frame >= events.response && frame < events.answered;
  const pulse = (Math.sin(frame / 7) + 1) / 2;
  const packetProgress = request ? progress(frame, events.request, events.calendarRead - 1) : progress(frame, events.response, events.answered - 1);
  const clickPulse = frame >= events.click && frame < events.submitted ? Math.sin(progress(frame, events.click, events.submitted) * Math.PI) : 0;
  return <WorldStage width={master.width} height={master.height}>
    <DataFlow width={master.width} height={master.height} points={response ? [...points].reverse() : points} color={response ? theme.success : theme.request} active={request || response} progress={packetProgress} label={response ? 'Calendar response to assistant' : 'Assistant request to calendar'} />
    {renderRegistry(['service', 'calendar', 'chat'] as const, {
      service: () => <EntityPlacement key="service" rect={layout.service} designWidth={300} designHeight={360}><ServiceObject25D label={fixture.serviceLabel} active={state.checking} pulse={pulse} /></EntityPlacement>,
      calendar: () => <EntityPlacement key="calendar" rect={layout.calendar} designWidth={uiMetrics.width} designHeight={uiMetrics.height}><CalendarDaySurface title={fixture.calendarTitle} day={fixture.day} rows={fixture.rows} selectedId="two" checked={state.checked} /></EntityPlacement>,
      chat: () => <EntityPlacement key="chat" rect={layout.chat} designWidth={uiMetrics.width} designHeight={uiMetrics.height}><ChatSurface title={fixture.chatTitle} question={state.question} answer={fixture.answer} submitted={state.submitted} checking={state.checking} answered={state.answered} cursorVisible={Math.floor(frame / 12) % 2 === 0} clickPulse={clickPulse} resultLabel={fixture.resultLabel} checkingLabel="Checking calendar" /></EntityPlacement>,
    })}
    <NarrativeOverlay title={chapter.title} caption={chapter.caption} step={index + 1} total={chapters.length} width={master.width} height={master.height} progress={progress(frame, 0, fixture.durationInFrames - 1)} />
    {showGuides ? <SafeZoneGuide rect={{ x: 60, y: 40, width: 1800, height: 1000 }} /> : null}
  </WorldStage>;
}
