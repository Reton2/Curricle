import { useState } from 'preact/hooks';
import type { ObjectiveStatus } from '../lib/types';

interface Props {
  objectiveId: string;
  courseId: string;
  initialStatus: ObjectiveStatus;
  initialConfidence: number | null;
}

const STATUS_META: Record<ObjectiveStatus, { label: string; dot: string }> = {
  todo: { label: 'To Do', dot: 'bg-stone-400' },
  in_progress: { label: 'In Progress', dot: 'bg-amber-600' },
  done: { label: 'Done', dot: 'bg-[var(--accent)]' },
  review: { label: 'Needs Review', dot: 'bg-rose-600' },
};

function emitProgress(
  objectiveId: string,
  courseId: string,
  status: ObjectiveStatus,
  confidence: number | null
) {
  window.dispatchEvent(
    new CustomEvent('curricle:progress-updated', {
      detail: { objectiveId, courseId, status, confidence },
    })
  );
}

export default function ObjectiveControls({
  objectiveId,
  courseId,
  initialStatus,
  initialConfidence,
}: Props) {
  const [status, setStatus] = useState<ObjectiveStatus>(initialStatus);
  const [confidence, setConfidence] = useState<number | null>(initialConfidence);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function save(nextStatus: ObjectiveStatus, nextConfidence: number | null) {
    const prevStatus = status;
    const prevConfidence = confidence;

    setStatus(nextStatus);
    setConfidence(nextConfidence);
    setSaving(true);
    setError(false);
    emitProgress(objectiveId, courseId, nextStatus, nextConfidence);

    try {
      const res = await fetch('/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectiveId,
          courseId,
          status: nextStatus,
          confidence: nextConfidence,
        }),
      });
      if (!res.ok) {
        throw new Error('Save failed');
      }
    } catch {
      setStatus(prevStatus);
      setConfidence(prevConfidence);
      setError(true);
      emitProgress(objectiveId, courseId, prevStatus, prevConfidence);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div class="no-print flex flex-wrap items-center gap-2">
      <div class="relative inline-flex items-center">
        <span
          class={`pointer-events-none absolute left-2.5 h-2 w-2 rounded-full transition-colors ${STATUS_META[status].dot} ${
            saving ? 'animate-pulse' : ''
          }`}
          aria-hidden="true"
        />
        <select
          aria-label="Objective status"
          value={status}
          disabled={saving}
          onChange={(e) =>
            save((e.target as HTMLSelectElement).value as ObjectiveStatus, confidence)
          }
          class="h-8 w-[142px] cursor-pointer rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] pr-7 pl-6 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none disabled:cursor-wait disabled:opacity-75"
        >
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>
      </div>

      <div
        class="inline-flex h-8 items-center gap-0.5 rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-0.5"
        role="group"
        aria-label="Mastery confidence"
      >
        <span class="px-1.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] uppercase">
          Conf
        </span>
        {[1, 2, 3, 4, 5].map((rating) => {
          const active = confidence !== null && rating <= confidence;
          return (
            <button
              key={rating}
              type="button"
              disabled={saving}
              aria-label={`Confidence ${rating} of 5`}
              aria-pressed={confidence === rating}
              onClick={() => save(status, confidence === rating ? null : rating)}
              class={`h-6 w-6 cursor-pointer rounded text-xs font-semibold tabular-nums transition disabled:cursor-wait ${
                active
                  ? 'bg-[var(--accent)] text-white'
                  : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {rating}
            </button>
          );
        })}
      </div>

      {error && (
        <span class="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          Save failed
        </span>
      )}
    </div>
  );
}
