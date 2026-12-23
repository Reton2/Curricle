import type { APIRoute } from 'astro';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../../db';
import { studySessions } from '../../db/schema';
import { getCurriculum } from '../../lib/curriculum';
import { jsonResponse, parseJsonBody } from '../../lib/http';

const sessionFieldsSchema = z.object({
  courseId: z.string().min(1).max(128),
  lessonId: z.string().min(1).max(128),
  minutes: z.number().int().min(1).max(720),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).nullable().optional(),
});

const updateSessionSchema = sessionFieldsSchema.extend({
  id: z.number().int().positive(),
});

const deleteSessionSchema = z.object({
  id: z.number().int().positive(),
});

export const GET: APIRoute = async () => {
  const programId = getCurriculum().program.id;
  const rows = await getDb()
    .select()
    .from(studySessions)
    .where(eq(studySessions.programId, programId))
    .orderBy(desc(studySessions.sessionDate), desc(studySessions.id));

  return jsonResponse({ sessions: rows });
};

export const POST: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, sessionFieldsSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const [saved] = await getDb()
    .insert(studySessions)
    .values({
      programId,
      courseId: body.data.courseId,
      lessonId: body.data.lessonId,
      minutes: body.data.minutes,
      sessionDate: body.data.sessionDate,
      notes: body.data.notes?.trim() || null,
    })
    .returning();

  return jsonResponse({ saved }, 201);
};

export const PATCH: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, updateSessionSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const [updated] = await getDb()
    .update(studySessions)
    .set({
      courseId: body.data.courseId,
      lessonId: body.data.lessonId,
      minutes: body.data.minutes,
      sessionDate: body.data.sessionDate,
      notes: body.data.notes?.trim() || null,
    })
    .where(and(eq(studySessions.id, body.data.id), eq(studySessions.programId, programId)))
    .returning();

  if (!updated) return jsonResponse({ error: 'Session not found' }, 404);
  return jsonResponse({ saved: updated });
};

export const DELETE: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, deleteSessionSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const [deleted] = await getDb()
    .delete(studySessions)
    .where(and(eq(studySessions.id, body.data.id), eq(studySessions.programId, programId)))
    .returning();

  if (!deleted) return jsonResponse({ error: 'Session not found' }, 404);
  return jsonResponse({ deleted });
};
