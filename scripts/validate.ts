import path from 'node:path';
import { loadCurriculumFromDir } from '../src/lib/curriculum';

const target = path.resolve(process.argv[2] ?? './examples/sample-curriculum');

try {
  const loaded = loadCurriculumFromDir(target);
  const totalHours = loaded.courses.reduce((sum, c) => sum + c.total_hours, 0);
  const totalObjectives = loaded.courses.reduce(
    (sum, c) => sum + c.weeks.reduce((wSum, w) => wSum + w.objectives.length, 0),
    0
  );
  console.log(
    `OK: "${loaded.program.title}" (${loaded.program.id}) — ${loaded.courses.length} courses, ${totalObjectives} objectives, ${totalHours}h total.`
  );
} catch (err) {
  console.error(`Validation failed for ${target}:`);
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
