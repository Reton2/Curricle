import type { APIRoute } from 'astro';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../../db';
import { checkpointLogs } from '../../db/schema';
import { getCurriculum } from '../../lib/curriculum';
import { jsonResponse, parseJsonBody } from '../../lib/http';

const createSchema = z.object({
  objectiveId: z.string().min(1).max(128),
  passed: z.boolean(),
  reflection: z.string().max(2000).optional(),
});

const deleteSchema = z.object({
  id: z.number().int().positive(),
});

export const GET: APIRoute = async ({ url }) => {
  const programId = getCurriculum().program.id;
  const objectiveId = url.searchParams.get('objectiveId');

  const rows = await getDb()
    .select()
    .from(checkpointLogs)
    .where(
      objectiveId
        ? and(eq(checkpointLogs.programId, programId), eq(checkpointLogs.objectiveId, objectiveId))
        : eq(checkpointLogs.programId, programId)
    )
    .orderBy(desc(checkpointLogs.loggedAt), desc(checkpointLogs.id));

  return jsonResponse({ logs: rows });
};

export const POST: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, createSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const [saved] = await getDb()
    .insert(checkpointLogs)
    .values({
      programId,
      objectiveId: body.data.objectiveId,
      passed: body.data.passed,
      reflection: body.data.reflection?.trim() || null,
    })
    .returning();

  return jsonResponse({ saved }, 201);
};

export const DELETE: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, deleteSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const [deleted] = await getDb()
    .delete(checkpointLogs)
    .where(and(eq(checkpointLogs.id, body.data.id), eq(checkpointLogs.programId, programId)))
    .returning();

  if (!deleted) return jsonResponse({ error: 'Log not found' }, 404);
  return jsonResponse({ deleted });
};
