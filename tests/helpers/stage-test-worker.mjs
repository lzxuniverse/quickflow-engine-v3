import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const request = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const resultPath = process.argv[3];
if (request.payload.mode === 'hang') {
  console.log('FIXTURE_HANG_STARTED');
  // Intentional blocked worker verifies a hard deadline, not an in-process Promise.race.
  while (true) { /* parent must terminate this owned test process */ }
}
if (request.payload.mode === 'error') {
  console.error('Explicit fixture validation failure');
  writeFileSync(resultPath, JSON.stringify({ status: 'failed', operation: request.operation, error: { code: 'FIXTURE_INVALID_PLAN', message: 'Invalid fixture plan at scenes[0].durationFrames' } }));
  process.exitCode = 1;
} else {
  const artifact = resolve(request.dir, 'artifact.txt'); writeFileSync(artifact, 'passed');
  console.log('Fixture operation completed');
  writeFileSync(resultPath, JSON.stringify({ status: 'passed', operation: request.operation, data: { artifact }, artifacts: [artifact] }));
}
