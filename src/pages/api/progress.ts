import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../../db';
import { objectiveProgress } from '../../db/schema';
import { getCurriculum } from '../../lib/curriculum';
import { jsonResponse, parseJsonBody } from '../../lib/http';

const upsertSchema = z.object({
  objectiveId: z.string().min(1).max(128),
  courseId: z.string().min(1).max(128),
  status: z.enum(['todo', 'in_progress', 'done', 'review']),
  confidence: z.number().int().min(1).max(5).nullable().optional(),
});

export const GET: APIRoute = async () => {
  const programId = getCurriculum().program.id;
  const rows = await getDb()
    .select()
    .from(objectiveProgress)
    .where(eq(objectiveProgress.programId, programId));

  return jsonResponse({ progress: rows });
};

export const PUT: APIRoute = async ({ request }) => {
  const body = await parseJsonBody(request, upsertSchema);
  if (!body.ok) return body.response;

  const programId = getCurriculum().program.id;
  const { objectiveId, courseId, status, confidence } = body.data;
  const now = new Date();

  const [saved] = await getDb()
    .insert(objectiveProgress)
    .values({
      programId,
      objectiveId,
      courseId,
      status,
      confidence: confidence ?? null,
      completedAt: status === 'done' ? now : null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [objectiveProgress.programId, objectiveProgress.objectiveId],
      set: {
        status,
        confidence: confidence ?? null,
        completedAt: status === 'done' ? now : null,
        updatedAt: now,
      },
    })
    .returning();

  return jsonResponse({ saved });
};
