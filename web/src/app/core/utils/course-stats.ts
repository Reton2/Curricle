import { CourseStats } from '../api/models/stats.model';

export function isCourseCompleted(course: CourseStats): boolean {
  return course.totalLessons > 0 && course.doneLessons === course.totalLessons;
}

export function isCourseOngoing(course: CourseStats): boolean {
  return (
    !isCourseCompleted(course) &&
    (course.inProgress > 0 || course.doneLessons > 0 || course.needsReview > 0)
  );
}
