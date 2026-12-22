import { useState } from 'preact/hooks';
import { BTN_PRIMARY, INPUT } from '../lib/styles';
import type { CheckpointAttempt } from '../lib/types';

interface Props {
  objectiveId: string;
  initialLogs: CheckpointAttempt[];
}

export default function CheckpointDrawer({ objectiveId, initialLogs }: Props) {
  const [open, setOpen] = useState(false);
  const [logs, setLogs] = useState<CheckpointAttempt[]>(initialLogs);
  const [passed, setPassed] = useState(true);
  const [reflection, setReflection] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: Event) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/checkpoints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectiveId,
          passed,
          reflection: reflection.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      setLogs((prev) => [
        {
          id: data.saved.id,
          passed: Boolean(data.saved.passed),
          reflection: data.saved.reflection ?? null,
          loggedAt: String(data.saved.loggedAt),
        },
        ...prev,
      ]);
      setReflection('');
    } catch {
      setError('Failed to save attempt.');
    } finally {
      setSaving(false);
    }
  }

  async function removeLog(id: number) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch('/api/checkpoints', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('Delete failed');
      setLogs((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError('Failed to delete attempt.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div class="no-print mt-3 border-t border-[var(--rule)] pt-2.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        class="inline-flex cursor-pointer items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent)] transition hover:opacity-80"
      >
        <span>{open ? '▾' : '▸'}</span>
        <span>Log Checkpoint Attempt{logs.length > 0 ? ` (${logs.length})` : ''}</span>
      </button>

      {open && (
        <div class="mt-3 space-y-3">
          <form onSubmit={onSubmit} class="space-y-2.5">
            <div class="inline-flex rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                onClick={() => setPassed(true)}
                class={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
                  passed
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Passed
              </button>
              <button
                type="button"
                onClick={() => setPassed(false)}
                class={`cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition ${
                  !passed
                    ? 'bg-rose-700 text-white'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                Needs Work
              </button>
            </div>

            <textarea
              rows={2}
              value={reflection}
              onInput={(e) => setReflection((e.target as HTMLTextAreaElement).value)}
              placeholder="Short reflection: what clicked, what tripped you up…"
              class={`${INPUT} h-auto py-2 text-xs`}
            />

            <div class="flex items-center gap-3">
              <button type="submit" disabled={saving} class={`${BTN_PRIMARY} h-7 px-3`}>
                {saving ? 'Saving…' : 'Save Attempt'}
              </button>
              {error && (
                <span class="text-xs font-medium text-rose-700 dark:text-rose-400">{error}</span>
              )}
            </div>
          </form>

          {logs.length > 0 && (
            <ul class="space-y-1.5">
              {logs.map((log) => (
                <li
                  key={log.id}
                  class="flex items-start justify-between gap-2 rounded-md border border-[var(--rule)] bg-[var(--surface)] px-3 py-2 text-xs"
                >
                  <div class="min-w-0 space-y-0.5">
                    <div class="flex items-center gap-2">
                      <span
                        class={`font-mono text-[10px] font-semibold uppercase ${
                          log.passed ? 'text-[var(--accent)]' : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {log.passed ? 'Passed' : 'Needs Work'}
                      </span>
                      <span class="font-mono text-[11px] text-[var(--ink-subtle)] tabular-nums">
                        {log.loggedAt.slice(0, 10)}
                      </span>
                    </div>
                    {log.reflection && <p class="text-[var(--ink)]">{log.reflection}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={busyId === log.id}
                    onClick={() => removeLog(log.id)}
                    aria-label="Delete attempt"
                    class="shrink-0 cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink-subtle)] transition hover:text-rose-700 disabled:opacity-40 dark:hover:text-rose-400"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
