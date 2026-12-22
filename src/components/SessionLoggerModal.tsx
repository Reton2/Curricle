import { useEffect, useRef, useState } from 'preact/hooks';
import { clampInt, toLocalIsoDate } from '../lib/dates';
import { BTN_PRIMARY, EDITORIAL_LINK, FIELD_LABEL, INPUT } from '../lib/styles';
import type { CourseOption } from '../lib/types';

interface Props {
  courses: CourseOption[];
}

export default function SessionLoggerModal({ courses }: Props) {
  const [open, setOpen] = useState(false);
  const [courseId, setCourseId] = useState(courses[0]?.id ?? '');
  const [lessonId, setLessonId] = useState(courses[0]?.lessons[0]?.id ?? '');
  const [minutes, setMinutes] = useState(60);
  const [sessionDate, setSessionDate] = useState(() => toLocalIsoDate());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCourse = courses.find((c) => c.id === courseId) ?? courses[0];
  const lessonOptions = selectedCourse?.lessons ?? [];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  function handleCourseChange(nextId: string) {
    setCourseId(nextId);
    const nextCourse = courses.find((c) => c.id === nextId);
    setLessonId(nextCourse?.lessons[0]?.id ?? '');
  }

  async function onSubmit(e: Event) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    const safeMinutes = clampInt(Number(minutes), 1, 720, 1);

    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          lessonId,
          minutes: safeMinutes,
          sessionDate,
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      window.dispatchEvent(new CustomEvent('curricle:session-created', { detail: data.saved }));
      setNotes('');
      setFeedback({ kind: 'ok', text: `Logged ${safeMinutes}m session` });
      setTimeout(() => {
        setFeedback(null);
        setOpen(false);
      }, 900);
    } catch {
      setFeedback({ kind: 'err', text: 'Failed to log session. Try again.' });
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = `${INPUT} px-2.5 text-xs`;

  return (
    <div ref={containerRef} class="relative">
      <button
        type="button"
        aria-label="Log study session"
        title="Log study session"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setFeedback(null);
          if (!open) setSessionDate(toLocalIsoDate());
          setOpen((v) => !v);
        }}
        class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-[var(--accent)] text-white transition hover:bg-[var(--accent-hover)]"
      >
        <svg
          class="h-4 w-4 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Log Study Session"
          class="absolute top-full right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-4 shadow-xl sm:w-96"
        >
          <div class="mb-3.5 flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
            <h2 class="font-serif text-base font-semibold text-[var(--ink)]">Log Study Session</h2>
            <button
              type="button"
              aria-label="Close dropdown"
              onClick={() => setOpen(false)}
              class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--ink-subtle)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              <svg
                class="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={onSubmit} class="space-y-3">
            <div>
              <label for="dropdown-session-course" class={FIELD_LABEL}>
                Course
              </label>
              <select
                id="dropdown-session-course"
                value={courseId}
                onChange={(e) => handleCourseChange((e.target as HTMLSelectElement).value)}
                class={inputClass}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label for="dropdown-session-lesson" class={FIELD_LABEL}>
                Lesson
              </label>
              <select
                id="dropdown-session-lesson"
                value={lessonId}
                onChange={(e) => setLessonId((e.target as HTMLSelectElement).value)}
                class={`${inputClass} font-mono`}
              >
                {lessonOptions.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.id} — {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label for="dropdown-session-minutes" class={FIELD_LABEL}>
                  Minutes
                </label>
                <input
                  id="dropdown-session-minutes"
                  type="number"
                  min={1}
                  max={720}
                  step={5}
                  value={minutes}
                  onInput={(e) => setMinutes(Number((e.target as HTMLInputElement).value))}
                  class={`${inputClass} tabular-nums`}
                />
              </div>
              <div>
                <label for="dropdown-session-date" class={FIELD_LABEL}>
                  Date
                </label>
                <input
                  id="dropdown-session-date"
                  type="date"
                  value={sessionDate}
                  onInput={(e) => setSessionDate((e.target as HTMLInputElement).value)}
                  class={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label for="dropdown-session-notes" class={FIELD_LABEL}>
                Note <span class="font-normal text-[var(--ink-subtle)] lowercase">(optional)</span>
              </label>
              <input
                id="dropdown-session-notes"
                type="text"
                value={notes}
                onInput={(e) => setNotes((e.target as HTMLInputElement).value)}
                placeholder="e.g. Ch 2 proofs"
                class={inputClass}
              />
            </div>

            {feedback && (
              <p
                class={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {feedback.text}
              </p>
            )}

            <div class="flex items-center justify-between gap-2 border-t border-[var(--rule)] pt-3">
              <a
                href="/sessions"
                onClick={() => setOpen(false)}
                class={`text-xs ${EDITORIAL_LINK}`}
              >
                Manage all sessions →
              </a>
              <button
                type="submit"
                disabled={submitting || !courseId || !lessonId}
                class={BTN_PRIMARY}
              >
                {submitting ? 'Saving…' : 'Save Session'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
