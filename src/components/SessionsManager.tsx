import { useEffect, useMemo, useState } from 'preact/hooks';
import { clampInt } from '../lib/dates';
import { BTN_SECONDARY, CARD, EMPTY_STATE, FIELD_LABEL } from '../lib/styles';
import type { CourseOption, SessionItem } from '../lib/types';
import HabitSummary from './HabitSummary';
import Pagination from './Pagination';
import SessionRow from './SessionRow';

interface Props {
  courses: CourseOption[];
  initialSessions: SessionItem[];
  weeklyTargetHours: number;
}

const PAGE_SIZE = 25;

export default function SessionsManager({ courses, initialSessions, weeklyTargetHours }: Props) {
  const [sessions, setSessions] = useState<SessionItem[]>(initialSessions);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<SessionItem | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  useEffect(() => {
    const onCreated = (e: Event) => {
      const saved = (e as CustomEvent<SessionItem>).detail;
      if (!saved) return;
      setSessions((prev) =>
        [saved, ...prev].sort((a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.id - a.id)
      );
    };
    window.addEventListener('curricle:session-created', onCreated);
    return () => window.removeEventListener('curricle:session-created', onCreated);
  }, []);

  const hasDateFilter = Boolean(dateFrom || dateTo);
  const filteredSessions = sessions.filter((s) => {
    if (dateFrom && s.sessionDate < dateFrom) return false;
    if (dateTo && s.sessionDate > dateTo) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredSessions.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const pagedSessions = filteredSessions.slice(startIdx, startIdx + PAGE_SIZE);

  function startEdit(s: SessionItem) {
    setError(null);
    setEditingId(s.id);
    setDraft({ ...s, notes: s.notes ?? '' });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
    setError(null);
  }

  async function saveEdit() {
    if (!draft) return;
    setBusyId(draft.id);
    setError(null);

    const payload = {
      id: draft.id,
      courseId: draft.courseId,
      lessonId: draft.lessonId,
      minutes: clampInt(Number(draft.minutes), 1, 720, 1),
      sessionDate: draft.sessionDate,
      notes: draft.notes?.trim() ? draft.notes.trim() : null,
    };

    try {
      const res = await fetch('/api/sessions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Update failed');
      const data = await res.json();
      setSessions((prev) =>
        prev
          .map((item) => (item.id === draft.id ? data.saved : item))
          .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.id - a.id)
      );
      setEditingId(null);
      setDraft(null);
    } catch {
      setError('Could not save changes. Check your values and try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function removeSession(id: number) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch('/api/sessions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('Delete failed');
      setSessions((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) cancelEdit();
    } catch {
      setError('Could not delete session. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div class="space-y-6">
      <HabitSummary
        allSessions={sessions}
        filteredSessions={filteredSessions}
        hasDateFilter={hasDateFilter}
        weeklyTargetHours={weeklyTargetHours}
      />

      <div class="flex flex-wrap items-end gap-3">
        <div>
          <label for="sessions-date-from" class={FIELD_LABEL}>
            From
          </label>
          <input
            id="sessions-date-from"
            type="date"
            value={dateFrom}
            onInput={(e) => {
              setDateFrom((e.target as HTMLInputElement).value);
              setPage(1);
            }}
            class="h-9 rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] tabular-nums transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
          />
        </div>
        <div>
          <label for="sessions-date-to" class={FIELD_LABEL}>
            To
          </label>
          <input
            id="sessions-date-to"
            type="date"
            value={dateTo}
            onInput={(e) => {
              setDateTo((e.target as HTMLInputElement).value);
              setPage(1);
            }}
            class="h-9 rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] tabular-nums transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
          />
        </div>
        {hasDateFilter && (
          <button
            type="button"
            onClick={() => {
              setDateFrom('');
              setDateTo('');
              setPage(1);
            }}
            class={`${BTN_SECONDARY} h-9`}
          >
            Clear dates
          </button>
        )}
      </div>

      {error && (
        <div class="rounded-md border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {filteredSessions.length === 0 ? (
        <div class={`${EMPTY_STATE} p-12`}>
          {hasDateFilter ? (
            'No study sessions in this date range.'
          ) : (
            <>
              No study sessions logged yet. Click{' '}
              <span class="font-semibold text-[var(--ink)]">+</span> in the top bar to record your
              first one.
            </>
          )}
        </div>
      ) : (
        <div class={`${CARD} overflow-x-auto`}>
          <table class="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr class="border-b border-[var(--rule-strong)] bg-[var(--surface-muted)]/60 font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
                <th class="px-4 py-3">Date</th>
                <th class="px-4 py-3">Course</th>
                <th class="px-4 py-3">Lesson</th>
                <th class="px-4 py-3">Duration</th>
                <th class="px-4 py-3">Note</th>
                <th class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--rule)]">
              {pagedSessions.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  courses={courses}
                  courseMap={courseMap}
                  draft={editingId === s.id ? draft : null}
                  isEditing={editingId === s.id}
                  isBusy={busyId === s.id}
                  onStartEdit={startEdit}
                  onDraftChange={setDraft}
                  onSave={saveEdit}
                  onCancel={cancelEdit}
                  onDelete={removeSession}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalItems={filteredSessions.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
