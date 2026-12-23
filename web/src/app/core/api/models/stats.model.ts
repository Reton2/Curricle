import { ObjectiveStatus } from './tracking.model';

export type PrereqState = 'none' | 'met' | 'in_progress' | 'unmet';

export interface NextUpLesson {
  courseSlug: string;
  courseId: string;
  courseTitle: string;
  week: number;
  lessonId: string;
  lessonTitle: string;
  status: ObjectiveStatus;
}

export interface CourseStats {
  courseId: string;
  slug: string;
  title: string;
  track: string;
  plan: string;
  level: string;
  tier: number;
  durationWeeks: number;
  prerequisites: string[];
  totalLessons: number;
  doneLessons: number;
  inProgress: number;
  needsReview: number;
  completionPct: number;
  loggedMinutes: number;
  estimatedHours: number;
  prereqsMet: boolean;
  prereqState: PrereqState;
  missingPrereqs: string[];
}

export interface ProgramStats {
  programId: string;
  programTitle: string;
  totalCourses: number;
  doneCourses: number;
  totalLessons: number;
  doneLessons: number;
  reviewCount: number;
  totalHours: number;
  completionPct: number;
  totalMinutes: number;
  activeTimers: number;
  nextUp: NextUpLesson | null;
  courses: CourseStats[];
}
