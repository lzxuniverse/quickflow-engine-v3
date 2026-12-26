import { Composition, getRemotionEnvironment } from 'remotion';
import { CalendarWorkflow } from '../fixtures/calendar-workflow/CalendarWorkflow.js';
import { fixture } from '../fixtures/calendar-workflow/story.js';
import type { WorkflowProps } from '../fixtures/calendar-workflow/CalendarWorkflow.js';
import { Phone390Preview } from './Phone390Preview.js';
import { resolvePreviewMode } from './preview-mode.js';
import type { PreviewMode } from './preview-mode.js';

interface StudioProps extends WorkflowProps { previewMode: PreviewMode }
function StudioMaster({ previewMode, showGuides }: StudioProps) {
  const content = <CalendarWorkflow showGuides={showGuides} />;
  return resolvePreviewMode(previewMode, getRemotionEnvironment()) === 'phone390' ? <Phone390Preview>{content}</Phone390Preview> : content;
}
export function RemotionRoot() {
  return <Composition id="CalendarWorkflow-16x9" component={StudioMaster} width={1920} height={1080} fps={fixture.fps} durationInFrames={fixture.durationInFrames} defaultProps={{
    previewMode: 'phone390',
    showGuides: false,
  }} />;
}
