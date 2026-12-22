import { useEffect, useState } from 'preact/hooks';
import { toLocalIsoDate } from '../lib/dates';

interface Props {
  lessonId: string;
  courseId: string;
  initialTotalMinutes: number;
  initialStartedAt: string | null;
}

function formatTotal(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatElapsed(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function LessonTimer({
  lessonId,
  courseId,
  initialTotalMinutes,
  initialStartedAt,
}: Props) {
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt);
  const [totalMinutes, setTotalMinutes] = useState<number>(initialTotalMinutes);
  const [elapsedSec, setElapsedSec] = useState<number>(() =>
    initialStartedAt
      ? Math.max(0, Math.floor((Date.now() - Date.parse(initialStartedAt)) / 1000))
      : 0
  );
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const running = startedAt !== null;

  useEffect(() => {
    const onSessionCreated = (e: Event) => {
      const detail = (e as CustomEvent<{ lessonId?: string; minutes?: number; source?: string }>)
        .detail;
      if (detail?.lessonId === lessonId && detail.source !== 'timer' && detail.minutes) {
        setTotalMinutes((m) => m + Number(detail.minutes));
      }
    };
    window.addEventListener('curricle:session-created', onSessionCreated);
    return () => window.removeEventListener('curricle:session-created', onSessionCreated);
  }, [lessonId]);

  useEffect(() => {
    if (!startedAt) {
      setElapsedSec(0);
      return;
    }
    const startMs = Date.parse(startedAt);
    const update = () => setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  async function toggle() {
    setBusy(true);
    setFailed(false);
    try {
      if (!running) {
        const res = await fetch('/api/timer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId, courseId }),
        });
        if (!res.ok) throw new Error('Start failed');
        const data = await res.json();
        setStartedAt(data.timer.startedAt);
      } else {
        const res = await fetch('/api/timer', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lessonId, sessionDate: toLocalIsoDate() }),
        });
        if (!res.ok) throw new Error('Stop failed');
        const data = await res.json();
        setStartedAt(null);
        setTotalMinutes((m) => m + Number(data.elapsedMinutes ?? 0));
        if (data.saved) {
          window.dispatchEvent(
            new CustomEvent('curricle:session-created', {
              detail: { ...data.saved, source: 'timer' },
            })
          );
        }
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={toggle}
      aria-label={running ? 'Stop lesson stopwatch and log session' : 'Start lesson stopwatch'}
      title={
        failed
          ? 'Timer request failed — click to retry'
          : running
            ? 'Stop & log session'
            : 'Start stopwatch'
      }
      class={`no-print inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 font-mono text-xs tabular-nums transition disabled:cursor-wait disabled:opacity-60 ${
        failed
          ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
          : running
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--ink)]'
      }`}
    >
      {running ? (
        <svg class="h-3 w-3 shrink-0 fill-current" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="3" y="3" width="10" height="10" rx="1.5" />
        </svg>
      ) : (
        <svg class="h-3 w-3 shrink-0 fill-current" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4.5 2.75a.75.75 0 0 1 1.14-.64l8 5.25a.75.75 0 0 1 0 1.28l-8 5.25A.75.75 0 0 1 4.5 13.25v-10.5Z" />
        </svg>
      )}
      {running && <span class="font-semibold">{formatElapsed(elapsedSec)}</span>}
      {running && <span class="text-[var(--rule-strong)]">·</span>}
      <span class={running ? 'text-[var(--ink-muted)]' : 'font-medium'}>
        {formatTotal(totalMinutes)}
      </span>
    </button>
  );
}
