import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { z } from 'zod';
import { renderInlineMath } from './math';

const labelMetaSchema = z.object({
  label: z.string().min(1),
  description: z.string().optional(),
  accent: z.string().optional(),
  order: z.number().int().optional(),
  priority: z.number().int().positive().optional(),
});

const resourceRefSchema = z.object({
  resource_id: z.string().min(1),
  sections: z.string().optional(),
  focus: z.string().optional(),
  optional: z.boolean().optional(),
});

const resourceEntrySchema = z.object({
  kind: z.string().min(1),
  priority_tier: z.number().int().positive().optional(),
  institution: z.string().optional(),
  title: z.string().min(1),
  authors: z.array(z.string()),
  edition: z.string(),
  isbn: z.string().optional(),
  access: z.string(),
  url: z.url({ protocol: /^https?$/ }).nullable(),
});

const programFileSchema = z.object({
  program: z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().default('[Description under consideration]'),
    version: z.string(),
    updated: z.string(),
    weekly_hour_target: z.number().positive().default(10),
    taxonomies: z.object({
      tracks: z.record(z.string(), labelMetaSchema),
      plans: z.record(z.string(), labelMetaSchema),
      levels: z.record(z.string(), labelMetaSchema),
      resource_kinds: z.record(z.string(), labelMetaSchema),
      exercise_types: z.record(z.string(), labelMetaSchema),
    }),
    pacing_profiles: z.record(z.string(), z.unknown()).default({}),
    dependency_order: z.array(z.string()).default([]),
  }),
  resources: z.record(z.string(), resourceEntrySchema),
});

const lessonSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  estimated_hours: z.number().positive().optional(),
  readings: z.array(resourceRefSchema).default([]),
  optional_open_courses: z.array(resourceRefSchema).default([]),
  videos: z
    .array(
      z.object({
        title: z.string(),
        source: z.string(),
        optional: z.boolean().default(true),
      })
    )
    .default([]),
  exercises: z
    .array(
      z.object({
        type: z.string().min(1),
        ref: z.string(),
      })
    )
    .default([]),
  checkpoint: z.string(),
});

const weekSchema = z
  .object({
    week: z.number().int().positive(),
    theme: z.string(),
    estimated_hours: z.number().positive(),
    lessons: z.array(lessonSchema).optional(),
    objectives: z.array(lessonSchema).optional(),
  })
  .transform(({ lessons, objectives, ...rest }) => ({
    ...rest,
    objectives: lessons ?? objectives ?? [],
  }));

const courseFileSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  track: z.string().min(1),
  tier: z.number().int().positive(),
  plan: z.string().min(1),
  level: z.string().min(1),
  duration_weeks: z.number().int().positive(),
  weekly_hours: z.number().positive(),
  total_hours: z.number().positive(),
  prerequisites: z.array(z.string()).default([]),
  prerequisite_skills: z.array(z.string()).default([]),
  motivation: z.string(),
  aims: z.array(z.string()),
  learning_outcomes: z.array(z.string()),
  primary_resources: z.array(resourceRefSchema).default([]),
  supplementary_resources: z.array(resourceRefSchema).default([]),
  optional_open_courses: z.array(resourceRefSchema).default([]),
  weeks: z.array(weekSchema),
  capstone: z.object({
    title: z.string(),
    deliverable: z.string(),
  }),
});

export type ProgramDoc = z.infer<typeof programFileSchema>;
export type CourseDoc = z.infer<typeof courseFileSchema>;
export type ResourceEntry = z.infer<typeof resourceEntrySchema>;
export type ResourceRef = z.infer<typeof resourceRefSchema>;

export interface LoadedCurriculum {
  program: ProgramDoc['program'];
  resources: Record<string, ResourceEntry>;
  courses: CourseDoc[];
  courseById: Map<string, CourseDoc>;
  courseBySlug: Map<string, CourseDoc>;
  resourceUsage: Map<string, Array<{ courseId: string; courseSlug: string; courseTitle: string }>>;
  renderedHtml: Map<string, string>;
}

export function getResourcePriority(
  res: ResourceEntry,
  taxonomies: ProgramDoc['program']['taxonomies']
): number {
  return res.priority_tier ?? taxonomies.resource_kinds[res.kind]?.priority ?? 99;
}

export function sortResourceRefs(refs: ResourceRef[], curriculum: LoadedCurriculum): ResourceRef[] {
  return [...refs].sort((a, b) => {
    const ra = curriculum.resources[a.resource_id];
    const rb = curriculum.resources[b.resource_id];
    return (
      getResourcePriority(ra, curriculum.program.taxonomies) -
      getResourcePriority(rb, curriculum.program.taxonomies)
    );
  });
}

export function loadCurriculumFromDir(dir: string): LoadedCurriculum {
  const programPath = path.join(dir, 'program.yaml');
  if (!fs.existsSync(programPath)) {
    throw new Error(`program.yaml not found in ${dir}`);
  }

  const programParsed = programFileSchema.parse(yaml.load(fs.readFileSync(programPath, 'utf8')));

  const { taxonomies } = programParsed.program;
  const resources = programParsed.resources;

  for (const [resId, res] of Object.entries(resources)) {
    if (!taxonomies.resource_kinds[res.kind]) {
      throw new Error(`Resource "${resId}" uses undeclared kind "${res.kind}"`);
    }
  }

  const coursesDir = path.join(dir, 'courses');
  const courseFiles = fs
    .readdirSync(coursesDir)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
    .sort();

  const courses = courseFiles.map((file) =>
    courseFileSchema.parse(yaml.load(fs.readFileSync(path.join(coursesDir, file), 'utf8')))
  );

  const courseById = new Map<string, CourseDoc>();
  const courseBySlug = new Map<string, CourseDoc>();
  const resourceUsage = new Map<
    string,
    Array<{ courseId: string; courseSlug: string; courseTitle: string }>
  >();
  const seenObjectives = new Set<string>();
  const renderedHtml = new Map<string, string>();

  const recordUsage = (resourceId: string, course: CourseDoc) => {
    const list = resourceUsage.get(resourceId) ?? [];
    if (!list.some((item) => item.courseId === course.id)) {
      list.push({ courseId: course.id, courseSlug: course.slug, courseTitle: course.title });
      resourceUsage.set(resourceId, list);
    }
  };

  for (const c of courses) {
    if (courseById.has(c.id)) throw new Error(`Duplicate course id "${c.id}"`);
    if (courseBySlug.has(c.slug)) throw new Error(`Duplicate course slug "${c.slug}"`);
    if (!taxonomies.tracks[c.track]) throw new Error(`Unknown track "${c.track}" in ${c.id}`);
    if (!taxonomies.plans[c.plan]) throw new Error(`Unknown plan "${c.plan}" in ${c.id}`);
    if (!taxonomies.levels[c.level]) throw new Error(`Unknown level "${c.level}" in ${c.id}`);

    const summedHours = c.weeks.reduce((sum, w) => sum + w.estimated_hours, 0);
    if (c.weeks.length !== c.duration_weeks || summedHours !== c.total_hours) {
      throw new Error(
        `Hour/week mismatch in ${c.id}: declared ${c.duration_weeks}w/${c.total_hours}h, got ${c.weeks.length}w/${summedHours}h`
      );
    }

    const allRefs = [
      ...c.primary_resources,
      ...c.supplementary_resources,
      ...c.optional_open_courses,
      ...c.weeks.flatMap((w) =>
        w.objectives.flatMap((o) => [...o.readings, ...o.optional_open_courses])
      ),
    ];

    for (const ref of allRefs) {
      if (!resources[ref.resource_id]) {
        throw new Error(`Unresolved resource_id "${ref.resource_id}" in ${c.id}`);
      }
      recordUsage(ref.resource_id, c);
    }

    c.learning_outcomes.forEach((lo, idx) => {
      renderedHtml.set(`${c.id}:lo:${idx}`, renderInlineMath(lo));
    });

    for (const w of c.weeks) {
      const lessonHours = w.objectives.reduce((sum, l) => sum + (l.estimated_hours ?? 0), 0);
      if (lessonHours > 0 && Math.abs(lessonHours - w.estimated_hours) > 0.01) {
        throw new Error(
          `Lesson hours mismatch in ${c.id} Week ${w.week}: declared ${w.estimated_hours}h, lessons sum to ${lessonHours}h`
        );
      }

      for (const o of w.objectives) {
        if (seenObjectives.has(o.id)) throw new Error(`Duplicate objective id "${o.id}"`);
        seenObjectives.add(o.id);
        renderedHtml.set(`obj:${o.id}:title`, renderInlineMath(o.title));
        renderedHtml.set(`obj:${o.id}:checkpoint`, renderInlineMath(o.checkpoint));

        o.exercises.forEach((ex, idx) => {
          if (!taxonomies.exercise_types[ex.type]) {
            throw new Error(`Unknown exercise type "${ex.type}" in ${o.id}`);
          }
          renderedHtml.set(`obj:${o.id}:ex:${idx}`, renderInlineMath(ex.ref));
        });
      }
    }

    courseById.set(c.id, c);
    courseBySlug.set(c.slug, c);
  }

  // Acyclic DAG check on prerequisites
  const state = new Map<string, 1 | 2>();
  const checkCycle = (id: string) => {
    state.set(id, 1);
    for (const prereq of courseById.get(id)!.prerequisites) {
      if (!courseById.has(prereq)) throw new Error(`Unknown prerequisite "${prereq}" in ${id}`);
      if (state.get(prereq) === 1) throw new Error(`Prerequisite cycle detected at "${prereq}"`);
      if (!state.has(prereq)) checkCycle(prereq);
    }
    state.set(id, 2);
  };
  for (const id of courseById.keys()) {
    if (!state.has(id)) checkCycle(id);
  }

  const orderIdx = new Map(programParsed.program.dependency_order.map((id, i) => [id, i]));
  courses.sort((a, b) => (orderIdx.get(a.id) ?? 999) - (orderIdx.get(b.id) ?? 999));

  return {
    program: programParsed.program,
    resources,
    courses,
    courseById,
    courseBySlug,
    resourceUsage,
    renderedHtml,
  };
}

let cached: LoadedCurriculum | null = null;

export function resolveActiveCurriculumDir(baseDir: string): string {
  if (fs.existsSync(path.join(baseDir, 'program.yaml'))) {
    return baseDir;
  }
  if (fs.existsSync(baseDir)) {
    const subdirs = fs
      .readdirSync(baseDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(baseDir, e.name, 'program.yaml')));
    if (subdirs.length === 1) {
      return path.join(baseDir, subdirs[0].name);
    }
  }
  return baseDir;
}

export function resolveCurriculumBaseDir(env: NodeJS.ProcessEnv = process.env): string {
  if (env.CURRICULUM_URL?.trim()) {
    return path.resolve(env.CURRICULUM_REMOTE_DIR ?? './data/remote-curriculum');
  }
  return path.resolve(env.CURRICULUM_DIR ?? './examples/sample-curriculum');
}

export function getCurriculum(): LoadedCurriculum {
  if (!cached) {
    const baseDir = resolveCurriculumBaseDir();
    cached = loadCurriculumFromDir(resolveActiveCurriculumDir(baseDir));
  }
  return cached;
}
