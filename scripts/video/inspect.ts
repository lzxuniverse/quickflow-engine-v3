import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { inspectPackage, option } from './intake.js';
import { embeddedPlans } from './package-plan.js';

try {
  const input = option(process.argv.slice(2), '--input');
  if (!input) throw new Error('Use --input with the exact selected attachment path');
  const intake = inspectPackage(input);
  const plans = embeddedPlans(intake);
  const output = resolve(dirname(intake.sourceSnapshot), 'inspection.json');
  const report = { ...intake, plans, authoringRequired: plans.length === 0, creativeDocuments: intake.files.filter((f) => /\.(md|txt|srt|vtt|json)$/i.test(f.path)).map((f) => f.path), thumbnailPromptFiles: intake.files.filter((f) => /thumbnail/i.test(f.path) && /\.(md|txt|json)$/i.test(f.path)).map((f) => f.path), reportPath: output };
  writeFileSync(output, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
