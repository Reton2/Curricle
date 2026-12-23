package dtos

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
	CourseSlug  string          `json:"courseSlug"`
	CourseID    string          `json:"courseId"`
	CourseTitle string          `json:"courseTitle"`
	Week        int             `json:"week"`
	LessonID    string          `json:"lessonId"`
	LessonTitle string          `json:"lessonTitle"`
	Status      ObjectiveStatus `json:"status"`
}

// CourseStats summarizes completion, metadata, and study time for a single course.
type CourseStats struct {
	CourseID       string      `json:"courseId"`
	Slug           string      `json:"slug"`
	Title          string      `json:"title"`
	Track          string      `json:"track"`
	Plan           string      `json:"plan"`
	Level          string      `json:"level"`
	Tier           int         `json:"tier"`
	DurationWeeks  int         `json:"durationWeeks"`
	Prerequisites  []string    `json:"prerequisites"`
	TotalLessons   int         `json:"totalLessons"`
	DoneLessons    int         `json:"doneLessons"`
	InProgress     int         `json:"inProgress"`
	NeedsReview    int         `json:"needsReview"`
	CompletionPct  float64     `json:"completionPct"`
	LoggedMinutes  int         `json:"loggedMinutes"`
	EstimatedHours float64     `json:"estimatedHours"`
	PrereqsMet     bool        `json:"prereqsMet"`
	PrereqState    PrereqState `json:"prereqState"`
	MissingPrereqs []string    `json:"missingPrereqs"`
}

// ProgramStats summarizes overall progress and study time across the program.
type ProgramStats struct {
	ProgramID     string        `json:"programId"`
	ProgramTitle  string        `json:"programTitle"`
	TotalCourses  int           `json:"totalCourses"`
	DoneCourses   int           `json:"doneCourses"`
	TotalLessons  int           `json:"totalLessons"`
	DoneLessons   int           `json:"doneLessons"`
	ReviewCount   int           `json:"reviewCount"`
	TotalHours    float64       `json:"totalHours"`
	CompletionPct float64       `json:"completionPct"`
	TotalMinutes  int           `json:"totalMinutes"`
	ActiveTimers  int           `json:"activeTimers"`
	NextUp        *NextUpLesson `json:"nextUp"`
	Courses       []CourseStats `json:"courses"`
}
