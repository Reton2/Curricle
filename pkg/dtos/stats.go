package dtos

import "time"

// PrereqState represents a course's prerequisite completion state.
type PrereqState string

const (
	PrereqNone       PrereqState = "none"
	PrereqMet        PrereqState = "met"
	PrereqInProgress PrereqState = "in_progress"
	PrereqUnmet      PrereqState = "unmet"
)

// NextUpLesson identifies the next recommended lesson for "Continue Studying".
type NextUpLesson struct {
	CourseSlug     string          `json:"courseSlug" validate:"required"`
	CourseID       string          `json:"courseId" validate:"required"`
	CourseTitle    string          `json:"courseTitle" validate:"required"`
	Week           int             `json:"week" validate:"required"`
	LessonID       string          `json:"lessonId" validate:"required"`
	LessonTitle    string          `json:"lessonTitle" validate:"required"`
	Status         ObjectiveStatus `json:"status" validate:"required"`
	TimerStartedAt *time.Time      `json:"timerStartedAt,omitempty"`
}

// CourseStats summarizes completion, metadata, and study time for a single course.
type CourseStats struct {
	CourseID       string      `json:"courseId" validate:"required"`
	Slug           string      `json:"slug" validate:"required"`
	Title          string      `json:"title" validate:"required"`
	Track          string      `json:"track" validate:"required"`
	Plan           string      `json:"plan" validate:"required"`
	Level          string      `json:"level" validate:"required"`
	Tier           int         `json:"tier" validate:"required"`
	DurationWeeks  int         `json:"durationWeeks" validate:"required"`
	Prerequisites  []string    `json:"prerequisites" validate:"required"`
	TotalLessons   int         `json:"totalLessons" validate:"required"`
	DoneLessons    int         `json:"doneLessons" validate:"required"`
	InProgress     int         `json:"inProgress" validate:"required"`
	NeedsReview    int         `json:"needsReview" validate:"required"`
	CompletionPct  float64     `json:"completionPct" validate:"required"`
	LoggedMinutes  int         `json:"loggedMinutes" validate:"required"`
	EstimatedHours float64     `json:"estimatedHours" validate:"required"`
	PrereqsMet     bool        `json:"prereqsMet" validate:"required"`
	PrereqState    PrereqState `json:"prereqState" validate:"required"`
	MissingPrereqs []string    `json:"missingPrereqs" validate:"required"`
}

// ProgramStats summarizes overall progress and study time across the program.
type ProgramStats struct {
	ProgramID     string        `json:"programId" validate:"required"`
	ProgramTitle  string        `json:"programTitle" validate:"required"`
	TotalCourses  int           `json:"totalCourses" validate:"required"`
	DoneCourses   int           `json:"doneCourses" validate:"required"`
	TotalLessons  int           `json:"totalLessons" validate:"required"`
	DoneLessons   int           `json:"doneLessons" validate:"required"`
	ReviewCount   int           `json:"reviewCount" validate:"required"`
	TotalHours    float64       `json:"totalHours" validate:"required"`
	CompletionPct float64       `json:"completionPct" validate:"required"`
	TotalMinutes  int           `json:"totalMinutes" validate:"required"`
	ActiveTimers  int           `json:"activeTimers" validate:"required"`
	NextUp        *NextUpLesson `json:"nextUp,omitempty"`
	Courses       []CourseStats `json:"courses" validate:"required"`
}
