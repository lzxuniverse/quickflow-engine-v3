import type { ActionTrack, AuthoredBeat, ScalarState } from '@qf/core';
import { compileSceneTimeline } from '@qf/composer';
import { evaluateActions } from '@qf/ui-sim';

export const fixture = Object.freeze({
  fps: 30, durationInFrames: 900, question: 'Am I free on Friday at 2 PM?',
  answer: 'Yes — 2 PM is free.', resultLabel: 'Friday · 2:00 PM',
  chatTitle: 'AI assistant', calendarTitle: 'Calendar', day: 'Friday', serviceLabel: 'API service',
  rows: [
    { id: 'one', time: '1 PM', label: 'Team sync', available: false },
    { id: 'two', time: '2 PM', label: 'No event', available: true },
    { id: 'three', time: '3 PM', label: 'Design review', available: false },
  ],
});
export const events = Object.freeze({ typing: 24, typed: 126, click: 140, submitted: 150, request: 180, calendarRead: 360, calendarFree: 450, response: 540, answered: 690 });
const beats: AuthoredBeat[] = [
  { id: 'question', durationSec: 6 }, { id: 'request', durationSec: 6 },
  { id: 'calendar', durationSec: 6 }, { id: 'response', durationSec: 5 }, { id: 'answer', durationSec: 7 },
];
export const timeline = compileSceneTimeline(beats, fixture.fps);
export interface WorkflowState extends ScalarState {
  question: string; submitted: boolean; checking: boolean; checked: boolean; answered: boolean;
}
export const actionTrack: ActionTrack<WorkflowState> = {
  initial: { question: '', submitted: false, checking: false, checked: false, answered: false },
  actions: [
    { id: 'type-question', eventId: 'question', kind: 'type', field: 'question', text: fixture.question, startFrame: events.typing, endFrame: events.typed },
    { id: 'submit', eventId: 'question', kind: 'set', field: 'submitted', value: true, startFrame: events.submitted, endFrame: events.submitted + 1 },
    { id: 'checking', eventId: 'request', kind: 'set', field: 'checking', value: true, startFrame: events.request, endFrame: events.request + 1 },
    { id: 'calendar-highlight', eventId: 'calendar', kind: 'set', field: 'checked', value: true, startFrame: events.calendarFree, endFrame: events.calendarFree + 1 },
    { id: 'answer', eventId: 'answer', kind: 'set', field: 'answered', value: true, startFrame: events.answered, endFrame: events.answered + 1 },
    { id: 'stop-checking', eventId: 'answer', kind: 'set', field: 'checking', value: false, startFrame: events.answered, endFrame: events.answered + 1 },
  ],
};
export const stateAt = (frame: number): WorkflowState => evaluateActions(actionTrack, frame);
export const chapters = [
  { id: 'question', title: 'Ask a real question.', caption: 'Am I free on Friday at 2 PM?' },
  { id: 'request', title: 'A request becomes an action.', caption: 'The service asks the calendar.' },
  { id: 'calendar', title: 'Read the schedule.', caption: 'Friday, 2 PM. No event — free.' },
  { id: 'response', title: 'The result travels back.', caption: 'Calendar → service → assistant.' },
  { id: 'answer', title: 'An answer grounded in data.', caption: 'Yes — Friday at 2 PM is free.' },
] as const;
