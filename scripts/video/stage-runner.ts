import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileDigest, readJson, safeOutput } from './build-files.js';

export interface WorkerResult<T = unknown> {
  status: 'passed' | 'failed' | 'timed-out'; data?: T; artifacts?: string[];
  error?: { code: string; message: string; details?: unknown }; operation: string;
}
export interface StageRecord {
  name: string; label: string; status: 'running' | 'passed' | 'failed' | 'timed-out' | 'interrupted';
  signature: string; attempt: number; startedAt: string; completedAt?: string;
  elapsedMs?: number; timeoutMs: number; pid?: number; exitCode?: number | null;
  logPath: string; resultPath: string; data?: unknown; error?: WorkerResult['error'];
  integrity?: { path: string; sha256: string }[]; reusedCount?: number;
}
export interface PipelineReport {
  schema: 'quickflow.build-report.v2'; key: string; status: 'building' | 'paused' | 'ready' | 'ready-with-warnings' | 'failed';
  episodeId: string; engineHash: string; stages: StageRecord[]; history: StageRecord[];
  lastCompletedStage: string | null; startedAt: string; completedAt?: string;
  [key: string]: unknown;
}
export class StageFailure extends Error {
  constructor(readonly stage: StageRecord, readonly reportPath: string) {
    super(`${stage.label}: ${stage.error?.message ?? stage.status}\nLog: ${stage.logPath}\nResult: ${stage.resultPath}\nBUILD_REPORT: ${reportPath}`);
  }
}
export class StageRunner {
  readonly reportPath: string;
  readonly report: PipelineReport;
  constructor(readonly root: string, readonly repository: string, initial: { key: string; engineHash: string; episodeId: string; status: PipelineReport['status']; [key: string]: unknown }) {
    safeOutput(root, repository); mkdirSync(root, { recursive: true });
    this.reportPath = resolve(root, 'BUILD_REPORT.json');
    this.report = existsSync(this.reportPath) ? readJson<PipelineReport>(this.reportPath) : { ...initial, schema: 'quickflow.build-report.v2', stages: [], history: [], lastCompletedStage: null, startedAt: new Date().toISOString() };
    if (this.report.key !== initial.key || this.report.engineHash !== initial.engineHash) throw new Error('Resume checkpoint belongs to a different input/code identity');
    console.log(`BUILD_REPORT: ${this.reportPath}`);
  }
  save(): void {
    const temporary = this.reportPath + '.tmp';
    writeFileSync(temporary, JSON.stringify(this.report, null, 2)); renameSync(temporary, this.reportPath);
  }
  valid(stage: StageRecord): boolean {
    if (stage.status !== 'passed' || !stage.integrity?.length) return false;
    try { return stage.integrity.every((entry) => fileDigest(safeOutput(entry.path, this.repository)) === entry.sha256); } catch { return false; }
  }
  complete(): boolean { return ['ready', 'ready-with-warnings'].includes(this.report.status) && this.report.stages.length > 0 && this.report.stages.every((s) => this.valid(s)); }
  token(name: string): string {
    const stage = this.report.stages.find((s) => s.name === name);
    if (!stage || !this.valid(stage)) throw new Error(`Missing valid dependency checkpoint: ${name}`);
    return JSON.stringify(stage.integrity);
  }
  async run<T>(name: string, label: string, signature: string, payload: Record<string, unknown>, timeoutMs: number, worker = resolve(this.repository, 'scripts/video/stage-worker.ts')): Promise<T> {
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3600000) throw new Error('Stage timeout must be 1..3600000 ms');
    const old = this.report.stages.find((s) => s.name === name);
    if (old?.signature === signature && this.valid(old)) {
      old.reusedCount = (old.reusedCount ?? 0) + 1;
      this.report.lastCompletedStage = name; this.save();
      console.log(`[${name}] REUSE checkpoint, attempt ${old.attempt}; ${old.resultPath}`);
      return old.data as T;
    }
    if (old) this.report.history.push({ ...old, status: old.status === 'running' ? 'interrupted' : old.status });
    const folder = resolve(this.root, 'stages', name); mkdirSync(folder, { recursive: true });
    const attempts = readdirSync(folder).filter((s) => /^attempt-\d+$/.test(s)).map((s) => Number(s.slice(8)));
    const attempt = Math.max(0, ...attempts) + 1; const dir = resolve(folder, `attempt-${attempt}`); mkdirSync(dir);
    const logPath = resolve(dir, 'stage.log'); const resultPath = resolve(dir, 'result.json'); const payloadPath = resolve(dir, 'request.json');
    const stage: StageRecord = { name, label, status: 'running', signature, attempt, startedAt: new Date().toISOString(), timeoutMs, logPath, resultPath };
    this.report.stages = this.report.stages.filter((s) => s.name !== name); this.report.stages.push(stage);
    this.report.status = 'building'; delete this.report.blocker; this.save();
    writeFileSync(payloadPath, JSON.stringify({ operation: name, dir, root: this.root, repository: this.repository, payload }, null, 2));
    const start = performance.now(); const line = (value: string) => { appendFileSync(logPath, value + '\n'); console.log(value); };
    line(`[${name}] START ${label}; timeout=${timeoutMs}ms; result=${resultPath}`);
    let timedOut = false; let spawnError: Error | undefined; let killer: ReturnType<typeof setTimeout> | undefined;
    const child = spawn(process.execPath, ['--import=tsx', worker, payloadPath, resultPath], { cwd: this.repository, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    if (child.pid) stage.pid = child.pid; this.save();
    child.stdout.on('data', (data: Buffer) => { appendFileSync(logPath, data); process.stdout.write(data); });
    child.stderr.on('data', (data: Buffer) => { appendFileSync(logPath, data); process.stderr.write(data); });
    const heartbeat = setInterval(() => line(`[${name}] RUNNING elapsed=${Math.round(performance.now() - start)}ms pid=${child.pid}`), 5000);
    const deadline = setTimeout(() => {
      timedOut = true; line(`[${name}] TIMEOUT after ${timeoutMs}ms; terminating owned worker tree pid=${child.pid}`);
      if (child.pid && process.platform === 'win32') {
        const kill = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { shell: false, windowsHide: true, stdio: 'ignore' });
        kill.on('error', () => { child.kill('SIGKILL'); });
      } else child.kill('SIGKILL');
      killer = setTimeout(() => { child.kill('SIGKILL'); }, 2000);
    }, timeoutMs);
    const exit = await new Promise<{ code: number | null; signal: string | null }>((done) => {
      child.on('error', (error) => { spawnError = error; });
      child.on('close', (code, signal) => done({ code, signal }));
    });
    clearTimeout(deadline); clearInterval(heartbeat); if (killer) clearTimeout(killer);
    stage.completedAt = new Date().toISOString(); stage.elapsedMs = Math.round(performance.now() - start); stage.exitCode = exit.code;
    let result: WorkerResult<T> | undefined;
    try { if (existsSync(resultPath)) result = readJson<WorkerResult<T>>(resultPath); } catch { /* handled as explicit invalid/missing result */ }
    if (timedOut) result = { status: 'timed-out', operation: name, error: { code: 'STAGE_TIMEOUT', message: `Deadline ${timeoutMs}ms exceeded; worker closed (${exit.signal ?? exit.code}).`, details: { timeoutMs, elapsedMs: stage.elapsedMs, pid: child.pid, workerClosed: true } } };
    else if (!result || spawnError || (exit.code !== 0 && result.status === 'passed')) result = { status: 'failed', operation: name, error: { code: spawnError ? 'SPAWN_ERROR' : 'WORKER_RESULT_MISSING', message: spawnError?.message ?? `Worker exited ${exit.code} without a valid successful result` } };
    writeFileSync(resultPath, JSON.stringify(result, null, 2));
    stage.status = result.status; stage.data = result.data;
    if (result.error) stage.error = result.error;
    if (stage.status === 'passed') {
      try {
        stage.integrity = [...new Set([resultPath, logPath, ...(result.artifacts ?? [])])].map((path) => ({ path: safeOutput(path, this.repository), sha256: fileDigest(safeOutput(path, this.repository)) }));
        this.report.lastCompletedStage = name;
      } catch (error) { stage.status = 'failed'; stage.error = { code: 'ARTIFACT_ERROR', message: error instanceof Error ? error.message : String(error) }; }
    }
    if (stage.status !== 'passed') { this.report.status = 'failed'; this.report.blocker = stage.error; }
    this.save();
    // Final status is outside the captured worker log, so stored integrity stays immutable.
    console.log(`[${name}] ${stage.status.toUpperCase()} elapsed=${stage.elapsedMs}ms; log=${logPath}; result=${resultPath}; lastCompleted=${this.report.lastCompletedStage}`);
    if (stage.status !== 'passed') throw new StageFailure(stage, this.reportPath);
    return result.data as T;
  }
}
