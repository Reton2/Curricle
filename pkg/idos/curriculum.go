package idos

import "github.com/Reton2/Curricle/pkg/dtos"

// ProgramFileIDO is the raw YAML representation of program.yaml.
type ProgramFileIDO struct {
	Program   ProgramIDO                  `yaml:"program"`
	Resources map[string]ResourceEntryIDO `yaml:"resources"`
}

type ProgramIDO struct {
	ID               string                    `yaml:"id"`
	Title            string                    `yaml:"title"`
	Description      string                    `yaml:"description"`
	Version          string                    `yaml:"version"`
	Updated          string                    `yaml:"updated"`
	WeeklyHourTarget float64                   `yaml:"weekly_hour_target"`
	Taxonomies       TaxonomiesIDO             `yaml:"taxonomies"`
	PacingProfiles   map[string]map[string]any `yaml:"pacing_profiles"`
	DependencyOrder  []string                  `yaml:"dependency_order"`
}

func (p ProgramIDO) ToDTO() dtos.Program {
	return dtos.Program{
		ID:               p.ID,
		Title:            p.Title,
		Description:      p.Description,
		Version:          p.Version,
		Updated:          p.Updated,
		WeeklyHourTarget: p.WeeklyHourTarget,
		Taxonomies:       p.Taxonomies.ToDTO(),
		PacingProfiles:   p.PacingProfiles,
		DependencyOrder:  p.DependencyOrder,
	}
}

type TaxonomiesIDO struct {
	Tracks        map[string]LabelMetaIDO `yaml:"tracks"`
	Plans         map[string]LabelMetaIDO `yaml:"plans"`
	Levels        map[string]LabelMetaIDO `yaml:"levels"`
	ResourceKinds map[string]LabelMetaIDO `yaml:"resource_kinds"`
	ExerciseTypes map[string]LabelMetaIDO `yaml:"exercise_types"`
}

func (t TaxonomiesIDO) ToDTO() dtos.Taxonomies {
	return dtos.Taxonomies{
		Tracks:        labelMapToDTO(t.Tracks),
		Plans:         labelMapToDTO(t.Plans),
		Levels:        labelMapToDTO(t.Levels),
		ResourceKinds: labelMapToDTO(t.ResourceKinds),
		ExerciseTypes: labelMapToDTO(t.ExerciseTypes),
	}
}

type LabelMetaIDO struct {
	Label       string `yaml:"label"`
	Description string `yaml:"description,omitempty"`
	Accent      string `yaml:"accent,omitempty"`
	Order       *int   `yaml:"order,omitempty"`
	Priority    *int   `yaml:"priority,omitempty"`
}

func (l LabelMetaIDO) ToDTO() dtos.LabelMeta {
	return dtos.LabelMeta{
		Label:       l.Label,
		Description: l.Description,
		Accent:      l.Accent,
		Order:       l.Order,
		Priority:    l.Priority,
	}
}

func labelMapToDTO(in map[string]LabelMetaIDO) map[string]dtos.LabelMeta {
	out := make(map[string]dtos.LabelMeta, len(in))
	for k, v := range in {
		out[k] = v.ToDTO()
	}
	return out
}

type ResourceEntryIDO struct {
	Kind         string   `yaml:"kind"`
	PriorityTier *int     `yaml:"priority_tier,omitempty"`
	Institution  string   `yaml:"institution,omitempty"`
	Title        string   `yaml:"title"`
	Authors      []string `yaml:"authors"`
	Edition      string   `yaml:"edition"`
	ISBN         string   `yaml:"isbn,omitempty"`
	Access       string   `yaml:"access"`
	URL          *string  `yaml:"url"`
}

func (r ResourceEntryIDO) ToDTO() dtos.ResourceEntry {
	return dtos.ResourceEntry{
		Kind:         r.Kind,
		PriorityTier: r.PriorityTier,
		Institution:  r.Institution,
		Title:        r.Title,
		Authors:      r.Authors,
		Edition:      r.Edition,
		ISBN:         r.ISBN,
		Access:       r.Access,
		URL:          r.URL,
	}
}

type ResourceRefIDO struct {
	ResourceID string `yaml:"resource_id"`
	Sections   string `yaml:"sections,omitempty"`
	Focus      string `yaml:"focus,omitempty"`
	Optional   *bool  `yaml:"optional,omitempty"`
}

func (r ResourceRefIDO) ToDTO() dtos.ResourceRef {
	return dtos.ResourceRef{
		ResourceID: r.ResourceID,
		Sections:   r.Sections,
		Focus:      r.Focus,
		Optional:   r.Optional,
	}
}

type VideoIDO struct {
	Title    string `yaml:"title"`
	Source   string `yaml:"source"`
	Optional *bool  `yaml:"optional,omitempty"`
}

func (v VideoIDO) ToDTO() dtos.Video {
	return dtos.Video{
		Title:    v.Title,
		Source:   v.Source,
		Optional: v.Optional,
	}
}

type ExerciseIDO struct {
	Type string `yaml:"type"`
	Ref  string `yaml:"ref"`
}

func (e ExerciseIDO) ToDTO() dtos.Exercise {
	return dtos.Exercise{
		Type: e.Type,
		Ref:  e.Ref,
	}
}

type LessonIDO struct {
	ID                  string           `yaml:"id"`
	Title               string           `yaml:"title"`
	EstimatedHours      *float64         `yaml:"estimated_hours,omitempty"`
	Readings            []ResourceRefIDO `yaml:"readings"`
	OptionalOpenCourses []ResourceRefIDO `yaml:"optional_open_courses"`
	Videos              []VideoIDO       `yaml:"videos"`
	Exercises           []ExerciseIDO    `yaml:"exercises"`
	Checkpoint          string           `yaml:"checkpoint"`
}

func (l LessonIDO) ToDTO() dtos.Lesson {
	return dtos.Lesson{
		ID:                  l.ID,
		Title:               l.Title,
		EstimatedHours:      l.EstimatedHours,
		Readings:            ToDTOs[dtos.ResourceRef](l.Readings),
		OptionalOpenCourses: ToDTOs[dtos.ResourceRef](l.OptionalOpenCourses),
		Videos:              ToDTOs[dtos.Video](l.Videos),
		Exercises:           ToDTOs[dtos.Exercise](l.Exercises),
		Checkpoint:          l.Checkpoint,
	}
}

// WeekIDO accepts both "lessons" and legacy "objectives" keys from YAML.
type WeekIDO struct {
	Week           int         `yaml:"week"`
	Theme          string      `yaml:"theme"`
	EstimatedHours float64     `yaml:"estimated_hours"`
	Lessons        []LessonIDO `yaml:"lessons"`
	Objectives     []LessonIDO `yaml:"objectives,omitempty"`
}

func (w WeekIDO) ToDTO() dtos.Week {
	return dtos.Week{
		Week:           w.Week,
		Theme:          w.Theme,
		EstimatedHours: w.EstimatedHours,
		Lessons:        ToDTOs[dtos.Lesson](w.Lessons),
	}
}

type CapstoneIDO struct {
	Title       string `yaml:"title"`
	Deliverable string `yaml:"deliverable"`
}

func (c CapstoneIDO) ToDTO() dtos.Capstone {
	return dtos.Capstone{
		Title:       c.Title,
		Deliverable: c.Deliverable,
	}
}

// CourseIDO is the raw YAML representation of a courses/*.yaml file.
type CourseIDO struct {
	ID                     string           `yaml:"id"`
	Slug                   string           `yaml:"slug"`
	Title                  string           `yaml:"title"`
	Track                  string           `yaml:"track"`
	Tier                   int              `yaml:"tier"`
	Plan                   string           `yaml:"plan"`
	Level                  string           `yaml:"level"`
	DurationWeeks          int              `yaml:"duration_weeks"`
	WeeklyHours            float64          `yaml:"weekly_hours"`
	TotalHours             float64          `yaml:"total_hours"`
	Prerequisites          []string         `yaml:"prerequisites"`
	PrerequisiteSkills     []string         `yaml:"prerequisite_skills"`
	Motivation             string           `yaml:"motivation"`
	Aims                   []string         `yaml:"aims"`
	LearningOutcomes       []string         `yaml:"learning_outcomes"`
	PrimaryResources       []ResourceRefIDO `yaml:"primary_resources"`
	SupplementaryResources []ResourceRefIDO `yaml:"supplementary_resources"`
	OptionalOpenCourses    []ResourceRefIDO `yaml:"optional_open_courses"`
	Weeks                  []WeekIDO        `yaml:"weeks"`
	Capstone               CapstoneIDO      `yaml:"capstone"`
}

func (c CourseIDO) ToDTO() dtos.Course {
	return dtos.Course{
		ID:                     c.ID,
		Slug:                   c.Slug,
		Title:                  c.Title,
		Track:                  c.Track,
		Tier:                   c.Tier,
		Plan:                   c.Plan,
		Level:                  c.Level,
		DurationWeeks:          c.DurationWeeks,
		WeeklyHours:            c.WeeklyHours,
		TotalHours:             c.TotalHours,
		Prerequisites:          c.Prerequisites,
		PrerequisiteSkills:     c.PrerequisiteSkills,
		Motivation:             c.Motivation,
		Aims:                   c.Aims,
		LearningOutcomes:       c.LearningOutcomes,
		PrimaryResources:       ToDTOs[dtos.ResourceRef](c.PrimaryResources),
		SupplementaryResources: ToDTOs[dtos.ResourceRef](c.SupplementaryResources),
		OptionalOpenCourses:    ToDTOs[dtos.ResourceRef](c.OptionalOpenCourses),
		Weeks:                  ToDTOs[dtos.Week](c.Weeks),
		Capstone:               c.Capstone.ToDTO(),
	}
}

// IndexedResourceIDO combines an internal resource entry with its priority and course usage.
type IndexedResourceIDO struct {
	ID       string
	Resource ResourceEntryIDO
	Priority int
	UsedBy   []dtos.ResourceUsage
}

func (r IndexedResourceIDO) ToDTO() dtos.IndexedResource {
	usedBy := r.UsedBy
	if usedBy == nil {
		usedBy = []dtos.ResourceUsage{}
	}
	return dtos.IndexedResource{
		ID:       r.ID,
		Resource: r.Resource.ToDTO(),
		Priority: r.Priority,
		UsedBy:   usedBy,
	}
}
