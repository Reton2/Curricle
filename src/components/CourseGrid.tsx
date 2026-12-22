import { useState } from 'preact/hooks';
import { EMPTY_STATE, PILL_ACTIVE, PILL_BASE, PILL_INACTIVE } from '../lib/styles';
import type { CourseSummary, FilterOption } from '../lib/types';
import CourseFolioCard from './CourseFolioCard';
import Pagination from './Pagination';

interface Props {
  courses: CourseSummary[];
  plans: FilterOption[];
  tracks: FilterOption[];
}

function isCourseCompleted(c: CourseSummary): boolean {
  return c.totalObjectives > 0 && c.doneObjectives === c.totalObjectives;
}

function isCourseOngoing(c: CourseSummary): boolean {
  return (
    !isCourseCompleted(c) &&
    (c.inProgressObjectives > 0 || c.doneObjectives > 0 || c.reviewObjectives > 0)
  );
}

const PAGE_SIZE = 12;

export default function CourseGrid({ courses, plans, tracks }: Props) {
  const [selectedPlan, setSelectedPlan] = useState<string>('all');
  const [selectedTrack, setSelectedTrack] = useState<string>('all');
  const [page, setPage] = useState<number>(1);

  const completedCount = courses.filter(isCourseCompleted).length;
  const ongoingCount = courses.filter(isCourseOngoing).length;
  const reviewCourseCount = courses.filter((c) => c.reviewObjectives > 0).length;

  const filtered = courses.filter((c) => {
    const completed = isCourseCompleted(c);
    const matchesTrack = selectedTrack === 'all' || c.track === selectedTrack;
    if (!matchesTrack) return false;

    if (selectedPlan === 'completed') return completed;
    if (selectedPlan === 'ongoing') return isCourseOngoing(c);
    if (selectedPlan === 'review') return c.reviewObjectives > 0;
    if (completed) return false;
    return selectedPlan === 'all' || c.plan === selectedPlan;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(startIdx, startIdx + PAGE_SIZE);
  const totalHours = filtered.reduce((s, c) => s + c.totalHours, 0);

  function selectPlan(next: string) {
    setSelectedPlan(next);
    setPage(1);
  }

  function selectTrack(next: string) {
    setSelectedTrack(next);
    setPage(1);
  }

  return (
    <div class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => selectPlan('all')}
            class={selectedPlan === 'all' ? PILL_ACTIVE : PILL_INACTIVE}
          >
            All Plans
          </button>
          <button
            type="button"
            onClick={() => selectPlan('ongoing')}
            class={`tabular-nums ${
              selectedPlan === 'ongoing' ? `${PILL_BASE} bg-amber-700 text-white` : PILL_INACTIVE
            }`}
          >
            Ongoing{ongoingCount > 0 ? ` (${ongoingCount})` : ''}
          </button>
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPlan(p.id)}
              class={selectedPlan === p.id ? PILL_ACTIVE : PILL_INACTIVE}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => selectPlan('completed')}
            class={`tabular-nums ${
              selectedPlan === 'completed'
                ? `${PILL_BASE} bg-[var(--stamp-blue)] text-white`
                : PILL_INACTIVE
            }`}
          >
            Completed{completedCount > 0 ? ` (${completedCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => selectPlan('review')}
            class={`tabular-nums ${
              selectedPlan === 'review' ? `${PILL_BASE} bg-rose-700 text-white` : PILL_INACTIVE
            }`}
          >
            Needs Review{reviewCourseCount > 0 ? ` (${reviewCourseCount})` : ''}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by track"
            value={selectedTrack}
            onChange={(e) => selectTrack((e.target as HTMLSelectElement).value)}
            class="h-8 cursor-pointer rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none"
          >
            <option value="all">All Tracks</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <span class="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'folio' : 'folios'} · {totalHours}h
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div class={EMPTY_STATE}>
          {selectedPlan === 'completed'
            ? 'No completed courses yet.'
            : selectedPlan === 'ongoing'
              ? 'No ongoing courses yet.'
              : selectedPlan === 'review'
                ? 'No courses have lessons marked for review.'
                : 'No active courses match the selected filters.'}
        </div>
      ) : (
        <div class="grid gap-6 md:grid-cols-2">
          {paged.map((c) => (
            <CourseFolioCard
              key={c.id}
              course={c}
              isComplete={isCourseCompleted(c)}
              isOngoing={isCourseOngoing(c)}
            />
          ))}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
