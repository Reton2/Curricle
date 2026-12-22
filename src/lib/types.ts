export type ObjectiveStatus = 'todo' | 'in_progress' | 'done' | 'review';

export type PrereqState = 'none' | 'met' | 'in_progress' | 'unmet';

export interface LessonOption {
  id: string;
  title: string;
}

export interface CourseOption {
  id: string;
  title: string;
  lessons: LessonOption[];
}

export interface FilterOption {
  id: string;
  label: string;
}

export interface CourseSummary {
  id: string;
  orderNumber: number;
  slug: string;
  title: string;
  track: string;
  trackLabel: string;
  trackAccent: string;
  plan: string;
  planLabel: string;
  levelLabel: string;
  tier: number;
  durationWeeks: number;
  totalHours: number;
  prerequisites: string[];
  prereqState: PrereqState;
  doneObjectives: number;
  inProgressObjectives: number;
  reviewObjectives: number;
  totalObjectives: number;
}

export interface SessionItem {
  id: number;
  courseId: string;
  lessonId: string;
  minutes: number;
  sessionDate: string;
  notes: string | null;
}

export interface CheckpointAttempt {
  id: number;
  passed: boolean;
  reflection: string | null;
  loggedAt: string;
}

export interface LibraryResourceItem {
  id: string;
  kind: string;
  kindLabel: string;
  title: string;
  authors: string[];
  edition: string;
  institution?: string;
  url: string | null;
  usedIn: Array<{ courseId: string; courseSlug: string; courseTitle: string }>;
}
