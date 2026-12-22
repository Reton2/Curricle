import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  CARD,
  EDITORIAL_LINK,
  EMPTY_STATE,
  INPUT,
  PILL_ACTIVE,
  PILL_INACTIVE,
} from '../lib/styles';
import type { CourseOption, FilterOption, LibraryResourceItem } from '../lib/types';
import Pagination from './Pagination';

interface Props {
  resources: LibraryResourceItem[];
  kinds: FilterOption[];
  courses: Pick<CourseOption, 'id' | 'title'>[];
}

const PAGE_SIZE = 25;

export default function ResourceLibrary({ resources, kinds, courses }: Props) {
  const [query, setQuery] = useState('');
  const [activeKind, setActiveKind] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [courseQuery, setCourseQuery] = useState('');
  const [courseOpen, setCourseOpen] = useState(false);
  const [page, setPage] = useState(1);
  const comboboxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!courseOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (comboboxRef.current && !comboboxRef.current.contains(e.target as Node)) {
        setCourseOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [courseOpen]);

  const matchingCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) => c.id.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)
    );
  }, [courses, courseQuery]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((res) => {
      if (activeKind !== 'all' && res.kind !== activeKind) return false;
      if (selectedCourse !== 'all' && !res.usedIn.some((u) => u.courseId === selectedCourse)) {
        return false;
      }
      if (!q) return true;
      const hay =
        `${res.title} ${res.authors.join(' ')} ${res.institution ?? ''} ${res.edition}`.toLowerCase();
      return hay.includes(q);
    });
  }, [resources, activeKind, selectedCourse, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function chooseCourse(id: string, label: string) {
    setSelectedCourse(id);
    setCourseQuery(label);
    setCourseOpen(false);
    setPage(1);
  }

  return (
    <div class="space-y-6">
      <div class="editorial-rule flex flex-col gap-4 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 class="heading-double font-serif text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
            Resource Library
          </h1>
          <p class="mt-1.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
            {filtered.length} of {resources.length} references sorted by priority tier.
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div ref={comboboxRef} class="relative w-full sm:w-64">
            <label for="library-course-input" class="sr-only">
              Filter by course
            </label>
            <input
              id="library-course-input"
              type="text"
              role="combobox"
              aria-expanded={courseOpen}
              aria-autocomplete="list"
              aria-controls="library-course-list"
              placeholder="All courses (type to filter…)"
              autocomplete="off"
              value={courseQuery}
              onFocus={() => setCourseOpen(true)}
              onInput={(e) => {
                const val = (e.target as HTMLInputElement).value;
                setCourseQuery(val);
                setCourseOpen(true);
                if (!val.trim()) {
                  setSelectedCourse('all');
                  setPage(1);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setCourseOpen(false);
              }}
              class={`${INPUT} pr-8`}
            />
            {selectedCourse !== 'all' && (
              <button
                type="button"
                aria-label="Clear course filter"
                onClick={() => chooseCourse('all', '')}
                class="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-[var(--ink-subtle)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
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
            )}
            {courseOpen && (
              <ul
                id="library-course-list"
                role="listbox"
                class="absolute top-full right-0 left-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] py-1 shadow-lg"
              >
                <li
                  role="option"
                  aria-selected={selectedCourse === 'all'}
                  onClick={() => chooseCourse('all', '')}
                  class="cursor-pointer px-3 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                >
                  All Courses
                </li>
                {matchingCourses.map((c) => (
                  <li
                    key={c.id}
                    role="option"
                    aria-selected={selectedCourse === c.id}
                    onClick={() => chooseCourse(c.id, `${c.id} — ${c.title}`)}
                    class="cursor-pointer px-3 py-2 text-xs text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                  >
                    <span class="mr-1.5 font-mono font-semibold text-[var(--ink-muted)] uppercase">
                      {c.id}
                    </span>
                    <span>{c.title}</span>
                  </li>
                ))}
                {matchingCourses.length === 0 && (
                  <li class="px-3 py-2 text-xs text-[var(--ink-subtle)]">No matching courses</li>
                )}
              </ul>
            )}
          </div>

          <div class="w-full sm:w-64">
            <label for="library-search" class="sr-only">
              Search resources
            </label>
            <input
              id="library-search"
              type="search"
              value={query}
              onInput={(e) => {
                setQuery((e.target as HTMLInputElement).value);
                setPage(1);
              }}
              placeholder="Search title, author, institution…"
              class={INPUT}
            />
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setActiveKind('all');
            setPage(1);
          }}
          class={activeKind === 'all' ? PILL_ACTIVE : PILL_INACTIVE}
        >
          All
        </button>
        {kinds.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => {
              setActiveKind(k.id);
              setPage(1);
            }}
            class={activeKind === k.id ? PILL_ACTIVE : PILL_INACTIVE}
          >
            {k.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div class={EMPTY_STATE}>No resources match your filters.</div>
      ) : (
        <div class={`${CARD} divide-y divide-[var(--rule)] overflow-hidden`}>
          {paged.map((res) => (
            <div
              key={res.id}
              class="flex flex-col justify-between gap-3 p-4 transition hover:bg-[var(--surface-muted)]/50 sm:flex-row sm:items-center"
            >
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span class="rounded border border-[var(--rule)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-medium text-[var(--ink-muted)]">
                    {res.kindLabel}
                  </span>
                  {res.institution && (
                    <span class="font-medium text-[var(--ink-muted)]">{res.institution}</span>
                  )}
                  <span class="text-[var(--ink-subtle)]">{res.edition}</span>
                </div>
                <div class="mt-1 font-serif text-base font-semibold text-[var(--ink)]">
                  {res.url ? (
                    <a href={res.url} target="_blank" rel="noreferrer" class={EDITORIAL_LINK}>
                      {res.title}
                    </a>
                  ) : (
                    res.title
                  )}
                </div>
                <p class="text-xs text-[var(--ink-muted)]">{res.authors.join(', ')}</p>
              </div>

              <div class="flex shrink-0 flex-wrap gap-1.5">
                {res.usedIn.map((u) => (
                  <a
                    key={u.courseId}
                    href={`/courses/${u.courseSlug}`}
                    class="rounded border border-[var(--rule)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)] transition hover:border-[var(--accent)]"
                  >
                    {u.courseId}
                  </a>
                ))}
              </div>
            </div>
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
