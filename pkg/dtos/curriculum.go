package dtos

// Program represents curriculum program metadata, taxonomies, and ordering.
type Program struct {
	ID               string                    `json:"id" validate:"required"`
	Title            string                    `json:"title" validate:"required"`
	Description      string                    `json:"description" validate:"required"`
	Version          string                    `json:"version" validate:"required"`
	Updated          string                    `json:"updated" validate:"required"`
	WeeklyHourTarget float64                   `json:"weeklyHourTarget" validate:"required"`
	Taxonomies       Taxonomies                `json:"taxonomies" validate:"required"`
	PacingProfiles   map[string]map[string]any `json:"pacingProfiles" validate:"required"`
	DependencyOrder  []string                  `json:"dependencyOrder" validate:"required"`
}

// Taxonomies defines allowed labels and metadata for tracks, plans, levels,
// resource kinds, and exercise types.
type Taxonomies struct {
	Tracks        map[string]LabelMeta `json:"tracks" validate:"required"`
	Plans         map[string]LabelMeta `json:"plans" validate:"required"`
	Levels        map[string]LabelMeta `json:"levels" validate:"required"`
	ResourceKinds map[string]LabelMeta `json:"resourceKinds" validate:"required"`
	ExerciseTypes map[string]LabelMeta `json:"exerciseTypes" validate:"required"`
}

// LabelMeta describes a taxonomy entry.
type LabelMeta struct {
	Label       string `json:"label" validate:"required"`
	Description string `json:"description,omitempty"`
	Accent      string `json:"accent,omitempty"`
	Order       *int   `json:"order,omitempty"`
	Priority    *int   `json:"priority,omitempty"`
}

// ResourceEntry describes a shared book, paper, open course, or video series.
type ResourceEntry struct {
	Kind         string   `json:"kind" validate:"required"`
	PriorityTier *int     `json:"priorityTier,omitempty"`
	Institution  string   `json:"institution,omitempty"`
	Title        string   `json:"title" validate:"required"`
	Authors      []string `json:"authors" validate:"required"`
	Edition      string   `json:"edition" validate:"required"`
	ISBN         string   `json:"isbn,omitempty"`
	Access       string   `json:"access" validate:"required"`
	URL          *string  `json:"url,omitempty"`
}

// ResourceRef references a resource from a course or lesson.
type ResourceRef struct {
	ResourceID string `json:"resourceId" validate:"required"`
	Sections   string `json:"sections,omitempty"`
	Focus      string `json:"focus,omitempty"`
	Optional   *bool  `json:"optional,omitempty"`
}

// Video describes a video attached to a lesson.
type Video struct {
	Title    string `json:"title" validate:"required"`
	Source   string `json:"source" validate:"required"`
	Optional *bool  `json:"optional,omitempty"`
}

// Exercise describes an exercise or derivation attached to a lesson.
type Exercise struct {
	Type string `json:"type" validate:"required"`
	Ref  string `json:"ref" validate:"required"`
}

// Lesson represents a single study unit.
type Lesson struct {
	ID                  string        `json:"id" validate:"required"`
	Title               string        `json:"title" validate:"required"`
	EstimatedHours      *float64      `json:"estimatedHours,omitempty"`
	Readings            []ResourceRef `json:"readings" validate:"required"`
	OptionalOpenCourses []ResourceRef `json:"optionalOpenCourses" validate:"required"`
	Videos              []Video       `json:"videos" validate:"required"`
	Exercises           []Exercise    `json:"exercises" validate:"required"`
	Checkpoint          string        `json:"checkpoint" validate:"required"`
}

// Week represents one week within a course.
type Week struct {
	Week           int      `json:"week" validate:"required"`
	Theme          string   `json:"theme" validate:"required"`
	EstimatedHours float64  `json:"estimatedHours" validate:"required"`
	Lessons        []Lesson `json:"lessons" validate:"required"`
}

// Capstone describes a course's capstone deliverable.
type Capstone struct {
	Title       string `json:"title" validate:"required"`
	Deliverable string `json:"deliverable" validate:"required"`
}

// Course represents a curriculum course.
type Course struct {
	ID                     string        `json:"id" validate:"required"`
	Slug                   string        `json:"slug" validate:"required"`
	Title                  string        `json:"title" validate:"required"`
	Track                  string        `json:"track" validate:"required"`
	Tier                   int           `json:"tier" validate:"required"`
	Plan                   string        `json:"plan" validate:"required"`
	Level                  string        `json:"level" validate:"required"`
	DurationWeeks          int           `json:"durationWeeks" validate:"required"`
	WeeklyHours            float64       `json:"weeklyHours" validate:"required"`
	TotalHours             float64       `json:"totalHours" validate:"required"`
	Prerequisites          []string      `json:"prerequisites" validate:"required"`
	PrerequisiteSkills     []string      `json:"prerequisiteSkills" validate:"required"`
	Motivation             string        `json:"motivation" validate:"required"`
	Aims                   []string      `json:"aims" validate:"required"`
	LearningOutcomes       []string      `json:"learningOutcomes" validate:"required"`
	PrimaryResources       []ResourceRef `json:"primaryResources" validate:"required"`
	SupplementaryResources []ResourceRef `json:"supplementaryResources" validate:"required"`
	OptionalOpenCourses    []ResourceRef `json:"optionalOpenCourses" validate:"required"`
	Weeks                  []Week        `json:"weeks" validate:"required"`
	Capstone               Capstone      `json:"capstone" validate:"required"`
}

// ResourceUsage records a course that references a resource.
type ResourceUsage struct {
	CourseID    string `json:"courseId" validate:"required"`
	CourseSlug  string `json:"courseSlug" validate:"required"`
	CourseTitle string `json:"courseTitle" validate:"required"`
}

// IndexedResource combines a resource entry with its ID, effective priority, and usage list.
type IndexedResource struct {
	ID       string          `json:"id" validate:"required"`
	Resource ResourceEntry   `json:"resource" validate:"required"`
	Priority int             `json:"priority" validate:"required"`
	UsedBy   []ResourceUsage `json:"usedBy" validate:"required"`
}
