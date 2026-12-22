import { sqliteTable, primaryKey, index, text, integer } from 'drizzle-orm/sqlite-core';

export const objectiveProgress = sqliteTable(
  'objective_progress',
  {
    programId: text('program_id').notNull(),
    objectiveId: text('objective_id').notNull(),
    courseId: text('course_id').notNull(),
    status: text('status').notNull().default('todo'), // todo | in_progress | done | review
    confidence: integer('confidence'), // 1..5
    completedAt: integer('completed_at', { mode: 'timestamp' }),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.objectiveId] }),
    index('idx_progress_program_course').on(table.programId, table.courseId),
  ]
);

export const studySessions = sqliteTable(
  'study_sessions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    programId: text('program_id').notNull(),
    courseId: text('course_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    minutes: integer('minutes').notNull(),
    sessionDate: text('session_date').notNull(), // YYYY-MM-DD
    notes: text('notes'),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('idx_sessions_program_date').on(table.programId, table.sessionDate),
    index('idx_sessions_program_course').on(table.programId, table.courseId),
  ]
);

export const activeTimers = sqliteTable(
  'active_timers',
  {
    programId: text('program_id').notNull(),
    lessonId: text('lesson_id').notNull(),
    courseId: text('course_id').notNull(),
    startedAt: integer('started_at', { mode: 'timestamp' }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.lessonId] }),
    index('idx_timers_program_course').on(table.programId, table.courseId),
  ]
);

export const checkpointLogs = sqliteTable(
  'checkpoint_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    programId: text('program_id').notNull(),
    objectiveId: text('objective_id').notNull(),
    passed: integer('passed', { mode: 'boolean' }).notNull().default(false),
    reflection: text('reflection'),
    loggedAt: integer('logged_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index('idx_checkpoints_program_objective').on(table.programId, table.objectiveId)]
);
