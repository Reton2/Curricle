package dtos

// Program represents curriculum program metadata, taxonomies, and ordering.
type Program struct {
	ID               string                    `json:"id"`
	Title            string                    `json:"title"`
	Description      string                    `json:"description"`
	Version          string                    `json:"version"`
	Updated          string                    `json:"updated"`
	WeeklyHourTarget float64                   `json:"weekly_hour_target"`
	Taxonomies       Taxonomies                `json:"taxonomies"`
	PacingProfiles   map[string]map[string]any `json:"pacing_profiles"`
	DependencyOrder  []string                  `json:"dependency_order"`
}

// Taxonomies defines allowed labels and metadata for tracks, plans, levels,
// resource kinds, and exercise types.
type Taxonomies struct {
	Tracks        map[string]LabelMeta `json:"tracks"`
	Plans         map[string]LabelMeta `json:"plans"`
	Levels        map[string]LabelMeta `json:"levels"`
	ResourceKinds map[string]LabelMeta `json:"resource_kinds"`
	ExerciseTypes map[string]LabelMeta `json:"exercise_types"`
}

// LabelMeta describes a taxonomy entry.
type LabelMeta struct {
	Label       string `json:"label"`
	Description string `json:"description,omitempty"`
	Accent      string `json:"accent,omitempty"`
	Order       *int   `json:"order,omitempty"`
	Priority    *int   `json:"priority,omitempty"`
}

// ResourceEntry describes a shared book, paper, open course, or video series.
type ResourceEntry struct {
	Kind         string   `json:"kind"`
	PriorityTier *int     `json:"priority_tier,omitempty"`
	Institution  string   `json:"institution,omitempty"`
	Title        string   `json:"title"`
	Authors      []string `json:"authors"`
	Edition      string   `json:"edition"`
	ISBN         string   `json:"isbn,omitempty"`
	Access       string   `json:"access"`
	URL          *string  `json:"url"`
}

// ResourceRef references a resource from a course or lesson.
type ResourceRef struct {
	ResourceID string `json:"resource_id"`
	Sections   string `json:"sections,omitempty"`
	Focus      string `json:"focus,omitempty"`
	Optional   *bool  `json:"optional,omitempty"`
}

// Video describes a video attached to a lesson.
type Video struct {
	Title    string `json:"title"`
	Source   string `json:"source"`
	Optional *bool  `json:"optional,omitempty"`
}

// Exercise describes an exercise or derivation attached to a lesson.
type Exercise struct {
	Type string `json:"type"`
	Ref  string `json:"ref"`
}

// Lesson represents a single study unit.
type Lesson struct {
	ID                  string        `json:"id"`
	Title               string        `json:"title"`
	EstimatedHours      *float64      `json:"estimated_hours,omitempty"`
	Readings            []ResourceRef `json:"readings"`
	OptionalOpenCourses []ResourceRef `json:"optional_open_courses"`
	Videos              []Video       `json:"videos"`
	Exercises           []Exercise    `json:"exercises"`
	Checkpoint          string        `json:"checkpoint"`
}

// Week represents one week within a course.
type Week struct {
	Week           int      `json:"week"`
	Theme          string   `json:"theme"`
	EstimatedHours float64  `json:"estimated_hours"`
	Lessons        []Lesson `json:"lessons"`
}

// Capstone describes a course's capstone deliverable.
type Capstone struct {
	Title       string `json:"title"`
	Deliverable string `json:"deliverable"`
}

// Course represents a curriculum course.
type Course struct {
	ID                     string        `json:"id"`
	Slug                   string        `json:"slug"`
	Title                  string        `json:"title"`
	Track                  string        `json:"track"`
	Tier                   int           `json:"tier"`
	Plan                   string        `json:"plan"`
	Level                  string        `json:"level"`
	DurationWeeks          int           `json:"duration_weeks"`
	WeeklyHours            float64       `json:"weekly_hours"`
	TotalHours             float64       `json:"total_hours"`
	Prerequisites          []string      `json:"prerequisites"`
	PrerequisiteSkills     []string      `json:"prerequisite_skills"`
	Motivation             string        `json:"motivation"`
	Aims                   []string      `json:"aims"`
	LearningOutcomes       []string      `json:"learning_outcomes"`
	PrimaryResources       []ResourceRef `json:"primary_resources"`
	SupplementaryResources []ResourceRef `json:"supplementary_resources"`
	OptionalOpenCourses    []ResourceRef `json:"optional_open_courses"`
	Weeks                  []Week        `json:"weeks"`
	Capstone               Capstone      `json:"capstone"`
}

// ResourceUsage records a course that references a resource.
type ResourceUsage struct {
	CourseID    string `json:"course_id"`
	CourseSlug  string `json:"course_slug"`
	CourseTitle string `json:"course_title"`
}

// IndexedResource combines a resource entry with its ID, effective priority, and usage list.
type IndexedResource struct {
	ID       string          `json:"id"`
	Resource ResourceEntry   `json:"resource"`
	Priority int             `json:"priority"`
	UsedBy   []ResourceUsage `json:"used_by"`
}
