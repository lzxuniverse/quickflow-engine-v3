import type { ReactNode } from 'react';
import { neutralTheme as theme, uiMetrics } from '@qf/tokens';
import { calendarRowBounds, chatRegions } from './index.js';

function AppMark({ kind }: { kind: 'chat' | 'calendar' | 'application' }) {
  if (kind === 'application') return <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true"><rect width="50" height="50" rx="12" fill="#287eb6" /><rect x="10" y="12" width="30" height="26" rx="4" fill="none" stroke="white" strokeWidth="3" /><path d="M10 20H40M17 27H33M17 32H27" stroke="white" strokeWidth="3" /></svg>;
  return <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true"><rect width="50" height="50" rx="12" fill={kind === 'chat' ? '#765de9' : '#287eb6'} />{kind === 'chat' ? <path d="M25 8L30 20L42 25L30 30L25 42L20 30L8 25L20 20Z" fill="white" /> : <><rect x="10" y="13" width="30" height="27" rx="5" fill="none" stroke="white" strokeWidth="3" /><path d="M10 22H40M18 8V17M32 8V17" stroke="white" strokeWidth="3" /><circle cx="25" cy="30" r="4" fill="white" /></>}</svg>;
}
export function AppPanel({ title, kind, accent, children }: { title: string; kind: 'chat' | 'calendar' | 'application'; accent: string; children: ReactNode }) {
  return <div style={{ width: uiMetrics.width, height: uiMetrics.height, borderRadius: 32, overflow: 'hidden', border: `3px solid ${accent}`, background: `linear-gradient(140deg, ${theme.panel}, #101b2c)`, boxSizing: 'border-box', boxShadow: '10px 14px 0 #050c1866, 0 24px 48px #0005', position: 'relative', color: theme.text, fontFamily: theme.fontFamily }}>
    <div style={{ height: 100, background: theme.panelTop, display: 'flex', alignItems: 'center', gap: 22, padding: '0 36px', borderBottom: `2px solid ${theme.border}`, boxSizing: 'border-box' }}>
      <span style={{ display: 'flex', gap: 10, marginRight: 8 }}>{[0, 1, 2].map((i) => <i key={i} style={{ width: 12, height: 12, borderRadius: '50%', background: '#8da1be' }} />)}</span>
      <AppMark kind={kind} /><strong style={{ fontSize: uiMetrics.titleFont }}>{title}</strong>
      <span style={{ marginLeft: 'auto', color: theme.muted, fontSize: 32 }}>{kind === 'calendar' ? 'DAY VIEW' : '•••'}</span>
    </div>
    {children}
  </div>;
}
export function ContentSurface({ title, body }: { title: string; body: string }) {
  return <AppPanel title={title} kind="application" accent={theme.request}><div style={{ position: 'absolute', left: 48, top: 156, width: 904, maxHeight: 440, fontSize: uiMetrics.bodyFont, lineHeight: 1.2, whiteSpace: 'pre-wrap' }}>{body}</div></AppPanel>;
}
export interface ChatSurfaceProps {
  title: string; question: string; answer: string; submitted: boolean; checking: boolean; answered: boolean;
  cursorVisible: boolean; clickPulse: number; resultLabel: string;
  checkingLabel?: string;
}
export function ChatSurface({ title, question, answer, submitted, checking, answered, cursorVisible, clickPulse, resultLabel, checkingLabel = 'Working on request' }: ChatSurfaceProps) {
  return <AppPanel title={title} kind="chat" accent={answered ? theme.success : theme.accent}>
    <div style={{ position: 'absolute', left: 48, top: 124, fontSize: 26, letterSpacing: 4, color: theme.muted }}>{submitted ? 'YOUR QUESTION' : 'ASK YOUR ASSISTANT'}</div>
    <div data-focus="question" style={{ position: 'absolute', left: chatRegions.question.x, top: chatRegions.question.y, width: chatRegions.question.width, height: chatRegions.question.height, boxSizing: 'border-box', padding: '22px 30px', borderRadius: 22, background: submitted ? '#51417d' : '#0b1425', border: `2px solid ${theme.accent}`, fontSize: uiMetrics.bodyFont, lineHeight: 1.13, whiteSpace: 'pre-wrap' }}>
      {question}{!submitted && cursorVisible ? <span style={{ color: theme.request }}>|</span> : null}
    </div>
    {!submitted ? <>
      <div style={{ position: 'absolute', left: 48, top: 406, fontSize: 34, color: theme.muted }}>A question becomes a connected action.</div>
      <div style={{ position: 'absolute', right: 48, bottom: 48, width: 94, height: 82, borderRadius: 22, background: '#7958ef', fontSize: 66, textAlign: 'center', lineHeight: '80px', boxShadow: `0 0 0 ${clickPulse * 22}px #b8a0ff44`, transform: `scale(${1 - clickPulse * 0.08})` }}>↑</div>
      {clickPulse > 0 ? <svg width="55" height="65" viewBox="0 0 55 65" style={{ position: 'absolute', right: 27, bottom: 17 }}><path d="M4 3L44 36L24 40L15 60Z" fill="white" stroke="#142237" strokeWidth="3" /></svg> : null}
    </> : <div style={{ position: 'absolute', left: 48, top: chatRegions.answer.y, width: 904 }}>
      {answered ? <><div data-focus="answer" style={{ fontSize: uiMetrics.bodyFont, lineHeight: 1.18, fontWeight: 700 }}>{answer}</div><div style={{ display: 'inline-block', marginTop: 22, padding: '12px 22px', border: `2px solid ${theme.success}`, borderRadius: 16, background: '#153e38', fontSize: 42, fontWeight: 700, color: theme.success }}>✓ {resultLabel}</div></> : <>
        <div style={{ fontSize: uiMetrics.bodyFont, fontWeight: 700, color: theme.text }}>{checking ? checkingLabel : 'Sending request'}</div>
        <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: 18, height: 18, borderRadius: '50%', background: theme.accent, opacity: cursorVisible || i === 1 ? 1 : 0.35 }} />)}</div>
      </>}
    </div>}
  </AppPanel>;
}
export interface CalendarRow { id: string; time: string; label: string; available: boolean }
export function CalendarDaySurface({ title, day, rows, selectedId, checked }: { title: string; day: string; rows: readonly CalendarRow[]; selectedId: string; checked: boolean }) {
  return <AppPanel title={title} kind="calendar" accent={checked && rows.find((r) => r.id === selectedId)?.available ? theme.success : theme.request}>
    <div style={{ position: 'absolute', left: 48, top: 126, fontSize: 68, fontWeight: 700 }}>{day}</div>
    <span style={{ position: 'absolute', right: 48, top: 146, fontSize: 32, color: theme.muted }}>YOUR SCHEDULE</span>
    {rows.map((row, index) => {
      const bounds = calendarRowBounds(index); const active = checked && row.id === selectedId;
      const highlight = row.available ? theme.success : theme.accent;
      return <div key={row.id} data-focus={row.id} style={{ position: 'absolute', left: bounds.x, top: bounds.y, width: bounds.width, height: bounds.height, display: 'flex', alignItems: 'center', gap: 20 }}>
        <strong style={{ fontSize: uiMetrics.rowFont, width: 178, flexShrink: 0, color: active ? highlight : theme.muted }}>{row.time}</strong>
        <div style={{ flex: 1, minWidth: 0, height: 100, borderRadius: 16, display: 'flex', alignItems: 'center', padding: '0 26px', boxSizing: 'border-box', border: `${active ? 4 : 2}px solid ${active ? highlight : theme.border}`, background: active ? row.available ? '#16453b' : '#34264c' : row.available ? '#1b2a40' : '#234268', color: active ? highlight : row.available ? theme.muted : theme.text, fontSize: uiMetrics.rowFont, fontWeight: active ? 700 : 400 }}>{active && row.available ? '✓ Free' : row.label}</div>
      </div>;
    })}
    <div style={{ position: 'absolute', bottom: 25, left: 48, fontSize: 28, color: theme.muted }}>{checked ? 'Availability returned to the assistant' : 'Read-only availability lookup'}</div>
  </AppPanel>;
}

export type WorkflowTone = 'neutral' | 'accent' | 'magenta' | 'cyan' | 'success' | 'danger' | 'warning';
const TONE_MAP: Record<WorkflowTone, { stroke: string; bg: string; text: string }> = {
  neutral: { stroke: '#476180', bg: '#16243a', text: '#f3f6ff' },
  accent: { stroke: '#7563FF', bg: '#221c47', text: '#c8bfff' },
  magenta: { stroke: '#D946EF', bg: '#381542', text: '#f7b8ff' },
  cyan: { stroke: '#22D3EE', bg: '#0f2f3d', text: '#99f3ff' },
  success: { stroke: '#34D399', bg: '#11382c', text: '#86f7cb' },
  danger: { stroke: '#FB7185', bg: '#3d1522', text: '#ffb3c0' },
  warning: { stroke: '#FBBF24', bg: '#3b2b0d', text: '#fde68a' },
};

export interface WorkflowCardRow { label: string; value: string; tone?: WorkflowTone | undefined; active?: boolean | undefined }
export interface WorkflowCardAction { label: string; tone?: 'neutral' | 'primary' | 'danger' | undefined; active?: boolean | undefined; clicked?: boolean | undefined }
export interface WorkflowCardSurfaceProps {
  width: number; height: number; eyebrow?: string | undefined; title: string; subtitle?: string | undefined;
  accent?: WorkflowTone | undefined; badge?: { text: string; tone: WorkflowTone } | undefined;
  rows?: readonly WorkflowCardRow[] | undefined; actions?: readonly WorkflowCardAction[] | undefined; footer?: string | undefined;
}
export function WorkflowCardSurface({ width, height, eyebrow, title, subtitle, accent = 'accent', badge, rows = [], actions = [], footer }: WorkflowCardSurfaceProps) {
  const t = TONE_MAP[accent];
  const compact = width < 700 || height < 460;
  return <div style={{ width, height, borderRadius: 28, border: `3px solid ${t.stroke}`, background: 'linear-gradient(155deg, #101b2e 0%, #09111f 100%)', boxSizing: 'border-box', padding: compact ? '28px 32px' : '34px 40px', display: 'flex', flexDirection: 'column', gap: compact ? 16 : 22, color: theme.text, fontFamily: theme.fontFamily, boxShadow: `0 22px 48px #00000077, 0 0 0 1px ${t.stroke}33`, overflow: 'hidden' }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
      <div style={{ minWidth: 0 }}>
        {eyebrow ? <div style={{ fontSize: compact ? 22 : 24, fontWeight: 700, letterSpacing: 2.5, color: t.text, textTransform: 'uppercase', marginBottom: 8 }}>{eyebrow}</div> : null}
        <div style={{ fontSize: compact ? 36 : 44, fontWeight: 800, lineHeight: 1.12, color: theme.text }}>{title}</div>
        {subtitle ? <div style={{ fontSize: compact ? 26 : 30, color: theme.muted, marginTop: 8, lineHeight: 1.25 }}>{subtitle}</div> : null}
      </div>
      {badge ? <div style={{ flexShrink: 0, padding: '10px 18px', borderRadius: 14, border: `2px solid ${TONE_MAP[badge.tone].stroke}`, background: TONE_MAP[badge.tone].bg, color: TONE_MAP[badge.tone].text, fontSize: compact ? 22 : 26, fontWeight: 800, letterSpacing: 0.6 }}>{badge.text}</div> : null}
    </div>
    {rows.length ? <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 12 : 14, marginTop: 4 }}>
      {rows.map((row, idx) => {
        const rt = TONE_MAP[row.tone ?? 'neutral'];
        return <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18, padding: compact ? '14px 18px' : '16px 22px', borderRadius: 16, background: row.active ? rt.bg : '#0e182a', border: `2px solid ${row.active ? rt.stroke : '#23354f'}` }}>
          <span style={{ fontSize: compact ? 26 : 30, color: theme.muted, fontWeight: 600 }}>{row.label}</span>
          <span style={{ fontSize: compact ? 28 : 32, color: row.tone && row.tone !== 'neutral' ? rt.text : theme.text, fontWeight: 800, textAlign: 'right' }}>{row.value}</span>
        </div>;
      })}
    </div> : null}
    {actions.length ? <div style={{ display: 'flex', gap: 16, marginTop: 'auto', paddingTop: 6 }}>
      {actions.map((act, idx) => {
        const isPrimary = act.tone === 'primary'; const isDanger = act.tone === 'danger';
        const bg = isPrimary ? '#7563FF' : isDanger ? '#3d1522' : '#18273e';
        const border = isPrimary ? '#a78bfa' : isDanger ? '#FB7185' : '#3a5170';
        return <div key={idx} style={{ flex: 1, padding: '16px 20px', borderRadius: 16, textAlign: 'center', fontSize: compact ? 28 : 32, fontWeight: 800, background: bg, border: `2px solid ${act.active ? '#ffffff' : border}`, color: '#ffffff', transform: act.clicked ? 'scale(0.95)' : 'scale(1)', boxShadow: act.active ? `0 0 0 4px ${border}66` : 'none' }}>{act.label}</div>;
      })}
    </div> : null}
    {footer ? <div style={{ marginTop: actions.length ? 4 : 'auto', fontSize: compact ? 22 : 25, color: theme.muted, borderTop: '1px solid #243752', paddingTop: 12 }}>{footer}</div> : null}
  </div>;
}

export interface WorkflowPipelineNode {
  id: string; label: string; sublabel?: string | undefined;
  status?: { label: string; tone: WorkflowTone } | undefined;
}
export interface WorkflowPipelineHop {
  from: string; to: string; label: string; sublabel?: string | undefined;
  active: boolean; completed: boolean; blocked?: boolean | undefined; tone: WorkflowTone; progress: number;
}
export interface WorkflowPipelineSurfaceProps {
  width: number; height: number; title?: string | undefined;
  nodes: readonly WorkflowPipelineNode[]; hops: readonly WorkflowPipelineHop[];
}
export function WorkflowPipelineSurface({ width, height, title, nodes, hops }: WorkflowPipelineSurfaceProps) {
  const count = Math.max(1, nodes.length);
  const padX = 48;
  const nodeW = Math.min(340, Math.floor((width - padX * 2 - (count - 1) * 48) / count));
  const nodeH = 190;
  const nodeY = Math.round(height * 0.34);
  const centers = new Map<string, { x: number; y: number }>();
  const span = count > 1 ? (width - padX * 2 - nodeW) / (count - 1) : 0;
  const positions = nodes.map((n, i) => {
    const x = Math.round(padX + i * span);
    centers.set(n.id, { x: x + nodeW / 2, y: nodeY + nodeH / 2 });
    return { node: n, x, y: nodeY };
  });
  const activeHop = hops.find((h) => h.active) ?? [...hops].reverse().find((h) => h.completed);
  return <div style={{ width, height, borderRadius: 28, border: '2px solid #29405e', background: 'linear-gradient(160deg, #0b1426 0%, #070d19 100%)', position: 'relative', overflow: 'hidden', fontFamily: theme.fontFamily, color: theme.text, boxSizing: 'border-box' }}>
    {title ? <div style={{ position: 'absolute', left: 40, top: 28, fontSize: 30, fontWeight: 800, letterSpacing: 1.5, color: '#99f3ff', textTransform: 'uppercase' }}>{title}</div> : null}
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {hops.map((hop, idx) => {
        const a = centers.get(hop.from); const b = centers.get(hop.to);
        if (!a || !b) return null;
        const forward = b.x >= a.x;
        const dist = Math.abs(b.x - a.x);
        const arc = dist > span * 1.3 || !forward ? (forward ? -135 : 135) : (idx % 2 === 0 ? -40 : 40);
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2 + arc;
        const t = Math.max(0, Math.min(1, hop.progress));
        const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x;
        const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * midY + t * t * b.y;
        const color = TONE_MAP[hop.tone].stroke;
        const visible = hop.active || hop.completed;
        return <g key={idx} opacity={visible ? 1 : 0.25}>
          <path d={`M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`} fill="none" stroke={visible ? color : '#334866'} strokeWidth={hop.active ? 7 : 4} strokeDasharray={hop.blocked ? '14 10' : undefined} strokeLinecap="round" />
          {hop.active ? <g transform={`translate(${px},${py})`}>
            <circle r="22" fill={color} opacity="0.28" />
            <circle r="11" fill={color} stroke="#ffffff" strokeWidth="3" />
          </g> : null}
        </g>;
      })}
    </svg>
    {positions.map(({ node, x, y }) => {
      const st = node.status ? TONE_MAP[node.status.tone] : undefined;
      return <div key={node.id} style={{ position: 'absolute', left: x, top: y, width: nodeW, height: nodeH, borderRadius: 22, border: `3px solid ${st ? st.stroke : '#3b5273'}`, background: 'linear-gradient(150deg, #132138, #0c1627)', padding: '20px 22px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: '0 16px 32px #00000066' }}>
        <div>
          <div style={{ fontSize: 32, fontWeight: 800, color: theme.text, lineHeight: 1.15 }}>{node.label}</div>
          {node.sublabel ? <div style={{ fontSize: 22, color: theme.muted, marginTop: 6 }}>{node.sublabel}</div> : null}
        </div>
        {node.status ? <div style={{ alignSelf: 'flex-start', padding: '7px 14px', borderRadius: 10, background: st!.bg, border: `2px solid ${st!.stroke}`, color: st!.text, fontSize: 21, fontWeight: 800 }}>{node.status.label}</div> : null}
      </div>;
    })}
    {activeHop ? <div style={{ position: 'absolute', left: 40, right: 40, bottom: 26, padding: '18px 26px', borderRadius: 18, border: `2px solid ${TONE_MAP[activeHop.tone].stroke}`, background: TONE_MAP[activeHop.tone].bg, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
      <span style={{ fontSize: 30, fontWeight: 800, color: TONE_MAP[activeHop.tone].text }}>{activeHop.label}</span>
      {activeHop.sublabel ? <span style={{ fontSize: 26, fontWeight: 600, color: theme.text }}>{activeHop.sublabel}</span> : null}
    </div> : null}
  </div>;
}

export interface WorkflowChecklistRule { label: string; detail: string; status: 'pending' | 'pass' | 'fail'; active?: boolean | undefined }
export interface WorkflowChecklistSurfaceProps {
  width: number; height: number; title: string; subtitle?: string | undefined;
  rules: readonly WorkflowChecklistRule[];
  decision?: { visible: boolean; label: string; detail: string; tone: 'success' | 'danger' | 'warning' } | undefined;
}
export function WorkflowChecklistSurface({ width, height, title, subtitle, rules, decision }: WorkflowChecklistSurfaceProps) {
  return <div style={{ width, height, borderRadius: 28, border: '3px solid #354e70', background: 'linear-gradient(155deg, #101c30 0%, #09111f 100%)', boxSizing: 'border-box', padding: '32px 38px', display: 'flex', flexDirection: 'column', gap: 18, color: theme.text, fontFamily: theme.fontFamily, boxShadow: '0 22px 48px #00000077', overflow: 'hidden' }}>
    <div>
      <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.15 }}>{title}</div>
      {subtitle ? <div style={{ fontSize: 27, color: theme.muted, marginTop: 6 }}>{subtitle}</div> : null}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {rules.map((rule, idx) => {
        const tone: WorkflowTone = rule.status === 'pass' ? 'success' : rule.status === 'fail' ? 'danger' : 'neutral';
        const st = TONE_MAP[tone];
        const mark = rule.status === 'pass' ? '✓ PASS' : rule.status === 'fail' ? '✕ FAIL' : '• CHECK';
        return <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18, padding: '16px 22px', borderRadius: 16, background: rule.status === 'pending' ? '#0d1728' : st.bg, border: `2px solid ${rule.active ? '#ffffff' : st.stroke}` }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 30, fontWeight: 800, color: theme.text }}>{rule.label}</div>
            <div style={{ fontSize: 24, color: theme.muted, marginTop: 4 }}>{rule.detail}</div>
          </div>
          <div style={{ flexShrink: 0, padding: '8px 16px', borderRadius: 12, border: `2px solid ${st.stroke}`, color: st.text, fontSize: 24, fontWeight: 800 }}>{mark}</div>
        </div>;
      })}
    </div>
    {decision && decision.visible ? <div style={{ marginTop: 'auto', padding: '18px 24px', borderRadius: 18, border: `3px solid ${TONE_MAP[decision.tone].stroke}`, background: TONE_MAP[decision.tone].bg, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
      <span style={{ fontSize: 34, fontWeight: 800, color: TONE_MAP[decision.tone].text }}>{decision.label}</span>
      <span style={{ fontSize: 26, fontWeight: 700, color: theme.text }}>{decision.detail}</span>
    </div> : null}
  </div>;
}
