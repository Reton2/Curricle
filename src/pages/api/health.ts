import type { APIRoute } from 'astro';
import { getDbClient } from '../../db';
import { getCurriculum } from '../../lib/curriculum';
import { jsonResponse } from '../../lib/http';

export const GET: APIRoute = async () => {
  try {
    const { program, courses } = getCurriculum();
    await getDbClient().execute('SELECT 1');
    return jsonResponse({ status: 'ok', programId: program.id, courses: courses.length });
  } catch (err) {
    console.error('[curricle] Health check failed:', err);
    return jsonResponse({ status: 'error', message: 'Health check failed' }, 503);
  }
};
