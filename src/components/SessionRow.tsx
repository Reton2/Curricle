import { BTN_PRIMARY, BTN_SECONDARY, INPUT_COMPACT } from '../lib/styles';
import type { CourseOption, SessionItem } from '../lib/types';

interface Props {
  session: SessionItem;
  courses: CourseOption[];
  courseMap: Map<string, CourseOption>;
  draft: SessionItem | null;
  isEditing: boolean;
  isBusy: boolean;
  onStartEdit: (s: SessionItem) => void;
  onDraftChange: (next: SessionItem) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: (id: number) => void;
}

export default function SessionRow({
  session: s,
  courses,
  courseMap,
  draft,
  isEditing,
  isBusy,
  onStartEdit,
  onDraftChange,
  onSave,
  onCancel,
  onDelete,
}: Props) {
  const courseTitle = courseMap.get(s.courseId)?.title ?? s.courseId;

  if (isEditing && draft) {
    const lessonOptions = courseMap.get(draft.courseId)?.lessons ?? [];
    return (
      <tr class="bg-[var(--accent-soft)]/50">
        <td class="px-3 py-2.5">
          <input
            type="date"
            value={draft.sessionDate}
            onInput={(e) =>
              onDraftChange({ ...draft, sessionDate: (e.target as HTMLInputElement).value })
            }
            class={`${INPUT_COMPACT} tabular-nums`}
          />
        </td>
        <td class="px-3 py-2.5">
          <select
            value={draft.courseId}
            onChange={(e) => {
              const nextId = (e.target as HTMLSelectElement).value;
              const nextLessons = courseMap.get(nextId)?.lessons ?? [];
              onDraftChange({
                ...draft,
                courseId: nextId,
                lessonId: nextLessons[0]?.id ?? draft.lessonId,
              });
            }}
            class={INPUT_COMPACT}
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} — {c.title}
              </option>
            ))}
          </select>
        </td>
        <td class="px-3 py-2.5">
          <select
            value={draft.lessonId}
            onChange={(e) =>
              onDraftChange({ ...draft, lessonId: (e.target as HTMLSelectElement).value })
            }
            class={`${INPUT_COMPACT} font-mono`}
          >
            {lessonOptions.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id}
              </option>
            ))}
          </select>
        </td>
        <td class="w-24 px-3 py-2.5">
          <input
            type="number"
            min={1}
            max={720}
            step={5}
            value={draft.minutes}
            onInput={(e) =>
              onDraftChange({ ...draft, minutes: Number((e.target as HTMLInputElement).value) })
            }
            class={`${INPUT_COMPACT} tabular-nums`}
          />
        </td>
        <td class="px-3 py-2.5">
          <input
            type="text"
            value={draft.notes ?? ''}
            onInput={(e) =>
              onDraftChange({ ...draft, notes: (e.target as HTMLInputElement).value })
            }
            placeholder="Optional note"
            class={INPUT_COMPACT}
          />
        </td>
        <td class="px-4 py-2.5 text-right whitespace-nowrap">
          <div class="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={onSave}
              class={`${BTN_PRIMARY} h-7 px-2.5`}
            >
              Save
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={onCancel}
              class={`${BTN_SECONDARY} h-7 px-2.5`}
            >
              Cancel
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr class="transition hover:bg-[var(--surface-muted)]/50">
      <td class="px-4 py-3 font-mono text-xs whitespace-nowrap text-[var(--ink-muted)] tabular-nums">
        {s.sessionDate}
      </td>
      <td class="px-4 py-3">
        <span class="mr-1.5 font-mono text-[11px] font-semibold text-[var(--ink-muted)] uppercase">
          {s.courseId}
        </span>
        <span class="text-xs font-medium text-[var(--ink)]">{courseTitle}</span>
      </td>
      <td class="px-4 py-3 font-mono text-xs whitespace-nowrap text-[var(--ink-muted)]">
        {s.lessonId}
      </td>
      <td class="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-[var(--ink)] tabular-nums">
        {s.minutes}m
      </td>
      <td class="max-w-xs truncate px-4 py-3 text-xs text-[var(--ink-muted)]">
        {s.notes || <span class="text-[var(--ink-subtle)]">—</span>}
      </td>
      <td class="px-4 py-3 text-right whitespace-nowrap">
        <div class="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStartEdit(s)}
            class="cursor-pointer rounded px-2 py-1 text-xs font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onDelete(s.id)}
            class="cursor-pointer rounded px-2 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
