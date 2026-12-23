import type { APIRoute } from 'astro';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../../db';
import { activeTimers, studySessions } from '../../db/schema';
import { getCurriculum } from '../../lib/curriculum';
import { jsonResponse, parseJsonBody } from '../../lib/http';

const startTimerSchema = z.object({
  lessonId: z.string().min(1).max(128),
  courseId: z.string().min(1).max(128),
});

const stopTimerSchema = z.object({
  lessonId: z.string().min(1).max(128),
  sessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const POST: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, startTimerSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const now = new Date();

  const [timer] = await getDb()
    .insert(activeTimers)
    .values({
      programId,
      lessonId: body.data.lessonId,
      courseId: body.data.courseId,
      startedAt: now,
    })
    .onConflictDoUpdate({
      target: [activeTimers.programId, activeTimers.lessonId],
      set: {
        courseId: body.data.courseId,
        startedAt: now,
      },
    })
    .returning();

  return jsonResponse(
    {
      timer: {
        lessonId: timer.lessonId,
        courseId: timer.courseId,
        startedAt:
          timer.startedAt instanceof Date ? timer.startedAt.toISOString() : String(timer.startedAt),
      },
    },
    201
  );
};

export const DELETE: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, stopTimerSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const db = getDb();

  const [existing] = await db
    .select()
    .from(activeTimers)
    .where(
      and(eq(activeTimers.programId, programId), eq(activeTimers.lessonId, body.data.lessonId))
    );

  if (!existing) {
    return jsonResponse({ error: 'No active timer for this lesson' }, 404);
  }

  const startedMs =
    existing.startedAt instanceof Date
      ? existing.startedAt.getTime()
      : new Date(existing.startedAt).getTime();
  const elapsedMinutes = Math.min(720, Math.max(1, Math.round((Date.now() - startedMs) / 60_000)));
  const sessionDate = body.data.sessionDate ?? new Date().toISOString().slice(0, 10);

  await db
    .delete(activeTimers)
    .where(
      and(eq(activeTimers.programId, programId), eq(activeTimers.lessonId, body.data.lessonId))
    );

  const [saved] = await db
    .insert(studySessions)
    .values({
      programId,
      courseId: existing.courseId,
      lessonId: existing.lessonId,
      minutes: elapsedMinutes,
      sessionDate,
      notes: null,
    })
    .returning();

  return jsonResponse({ saved, elapsedMinutes });
};
