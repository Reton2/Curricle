package yamlfs

import (
	"fmt"
	"math"
	"net/url"
	"regexp"
	"strings"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/idos"
)

var (
	semverRe = regexp.MustCompile(`^\d+\.\d+\.\d+$`)
	dateRe   = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`)
	slugRe   = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)
)

func validationErr(field, format string, args ...any) error {
	return &domain.ValidationError{
		Field:   field,
		Message: fmt.Sprintf(format, args...),
	}
}

func validateProgramFile(pf *idos.ProgramFileIDO) error {
	if err := validateProgramHeader(&pf.Program); err != nil {
		return err
	}
	if err := validateAllTaxonomies(pf.Program.Taxonomies); err != nil {
		return err
	}
	if err := validatePacingProfiles(&pf.Program); err != nil {
		return err
	}
	if err := validateDependencyOrder(&pf.Program); err != nil {
		return err
	}
	return validateProgramResources(pf)
}

func validateProgramHeader(p *idos.ProgramIDO) error {
	if strings.TrimSpace(p.ID) == "" {
		return validationErr("program.id", "must not be empty")
	}
	if strings.TrimSpace(p.Title) == "" {
		return validationErr("program.title", "must not be empty")
	}
	if strings.TrimSpace(p.Description) == "" {
		p.Description = "[Description under consideration]"
	}
	if !semverRe.MatchString(p.Version) {
		return validationErr("program.version", "must match semver X.Y.Z, got %q", p.Version)
	}
	if !dateRe.MatchString(p.Updated) {
		return validationErr("program.updated", "must match YYYY-MM-DD, got %q", p.Updated)
	}
	if p.WeeklyHourTarget == 0 {
		p.WeeklyHourTarget = 10
	} else if p.WeeklyHourTarget < 0 {
		return validationErr("program.weekly_hour_target", "must be > 0")
	}
	return nil
}

func validateAllTaxonomies(tax idos.TaxonomiesIDO) error {
	groups := []struct {
		field string
		m     map[string]idos.LabelMetaIDO
	}{
		{"program.taxonomies.tracks", tax.Tracks},
		{"program.taxonomies.plans", tax.Plans},
		{"program.taxonomies.levels", tax.Levels},
		{"program.taxonomies.resource_kinds", tax.ResourceKinds},
		{"program.taxonomies.exercise_types", tax.ExerciseTypes},
	}
	for _, g := range groups {
		if err := validateTaxonomy(g.field, g.m); err != nil {
			return err
		}
	}
	return nil
}

func validatePacingProfiles(p *idos.ProgramIDO) error {
	if p.PacingProfiles == nil {
		p.PacingProfiles = map[string]map[string]any{}
		return nil
	}
	for name, profile := range p.PacingProfiles {
		if err := validatePacingWeeklyHours(name, profile["weekly_hours"]); err != nil {
			return err
		}
	}
	return nil
}

func validatePacingWeeklyHours(name string, raw any) error {
	if raw == nil {
		return nil
	}
	var wh float64
	switch v := raw.(type) {
	case int:
		wh = float64(v)
	case float64:
		wh = v
	default:
		return validationErr("program.pacing_profiles."+name, "weekly_hours must be a number")
	}
	if wh <= 0 {
		return validationErr("program.pacing_profiles."+name, "weekly_hours must be > 0")
	}
	return nil
}

func validateDependencyOrder(p *idos.ProgramIDO) error {
	if p.DependencyOrder == nil {
		p.DependencyOrder = []string{}
		return nil
	}
	seen := make(map[string]struct{}, len(p.DependencyOrder))
	for _, id := range p.DependencyOrder {
		if strings.TrimSpace(id) == "" {
			return validationErr("program.dependency_order", "entries must not be empty")
		}
		if _, dup := seen[id]; dup {
			return validationErr("program.dependency_order", "duplicate course id %q", id)
		}
		seen[id] = struct{}{}
	}
	return nil
}

func validateProgramResources(pf *idos.ProgramFileIDO) error {
	if pf.Resources == nil {
		pf.Resources = map[string]idos.ResourceEntryIDO{}
		return nil
	}
	for resID, res := range pf.Resources {
		if err := validateResource(resID, res, pf.Program.Taxonomies); err != nil {
			return err
		}
	}
	return nil
}

func validateTaxonomy(field string, m map[string]idos.LabelMetaIDO) error {
	if m == nil {
		return validationErr(field, "is required")
	}
	for k, meta := range m {
		if strings.TrimSpace(meta.Label) == "" {
			return validationErr(field+"."+k, "label must not be empty")
		}
		if meta.Priority != nil && *meta.Priority < 1 {
			return validationErr(field+"."+k, "priority must be >= 1")
		}
	}
	return nil
}

func validateResource(resID string, res idos.ResourceEntryIDO, tax idos.TaxonomiesIDO) error {
	prefix := "resources." + resID
	if _, ok := tax.ResourceKinds[res.Kind]; !ok {
		return validationErr(prefix+".kind", "undeclared resource kind %q", res.Kind)
	}
	if res.PriorityTier != nil && *res.PriorityTier < 1 {
		return validationErr(prefix+".priority_tier", "must be >= 1")
	}
	if strings.TrimSpace(res.Title) == "" {
		return validationErr(prefix+".title", "must not be empty")
	}
	if err := validateAuthors(prefix, res.Authors); err != nil {
		return err
	}
	return validateHTTPURL(prefix+".url", res.URL)
}

func validateAuthors(prefix string, authors []string) error {
	for i, author := range authors {
		if strings.TrimSpace(author) == "" {
			return validationErr(fmt.Sprintf("%s.authors[%d]", prefix, i), "must not be empty")
		}
	}
	return nil
}

func validateHTTPURL(field string, raw *string) error {
	if raw == nil {
		return nil
	}
	u, err := url.Parse(*raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return validationErr(field, "must be a valid http(s) URL, got %q", *raw)
	}
	return nil
}

func normalizeAndValidateCourse(c *idos.CourseIDO, pf *idos.ProgramFileIDO, lessonCourse map[string]string) error {
	prefix := fmt.Sprintf("course[%s]", c.ID)
	if err := validateCourseIdentity(c, prefix, pf.Program.Taxonomies); err != nil {
		return err
	}
	if err := validateCourseContent(c, prefix); err != nil {
		return err
	}
	normalizeCourseSlices(c)
	return validateCourseWeeks(c, prefix, pf.Program.Taxonomies, lessonCourse)
}

func validateCourseIdentity(c *idos.CourseIDO, prefix string, tax idos.TaxonomiesIDO) error {
	if strings.TrimSpace(c.ID) == "" {
		return validationErr("course.id", "must not be empty")
	}
	if !slugRe.MatchString(c.Slug) {
		return validationErr(prefix+".slug", "must match lowercase kebab-case, got %q", c.Slug)
	}
	if strings.TrimSpace(c.Title) == "" {
		return validationErr(prefix+".title", "must not be empty")
	}
	if _, ok := tax.Tracks[c.Track]; !ok {
		return validationErr(prefix+".track", "unknown track %q", c.Track)
	}
	if c.Tier < 1 {
		return validationErr(prefix+".tier", "must be >= 1")
	}
	if _, ok := tax.Plans[c.Plan]; !ok {
		return validationErr(prefix+".plan", "unknown plan %q", c.Plan)
	}
	if _, ok := tax.Levels[c.Level]; !ok {
		return validationErr(prefix+".level", "unknown level %q", c.Level)
	}
	return nil
}

func validateCourseContent(c *idos.CourseIDO, prefix string) error {
	if c.DurationWeeks < 1 {
		return validationErr(prefix+".duration_weeks", "must be >= 1")
	}
	if c.WeeklyHours <= 0 {
		return validationErr(prefix+".weekly_hours", "must be > 0")
	}
	if c.TotalHours <= 0 {
		return validationErr(prefix+".total_hours", "must be > 0")
	}
	if strings.TrimSpace(c.Motivation) == "" {
		return validationErr(prefix+".motivation", "must not be empty")
	}
	if len(c.Aims) == 0 {
		return validationErr(prefix+".aims", "must have at least 1 item")
	}
	if len(c.LearningOutcomes) == 0 {
		return validationErr(prefix+".learning_outcomes", "must have at least 1 item")
	}
	if strings.TrimSpace(c.Capstone.Title) == "" || strings.TrimSpace(c.Capstone.Deliverable) == "" {
		return validationErr(prefix+".capstone", "title and deliverable must not be empty")
	}
	if len(c.Weeks) == 0 {
		return validationErr(prefix+".weeks", "must have at least 1 week")
	}
	return nil
}

func normalizeCourseSlices(c *idos.CourseIDO) {
	if c.Prerequisites == nil {
		c.Prerequisites = []string{}
	}
	if c.PrerequisiteSkills == nil {
		c.PrerequisiteSkills = []string{}
	}
	if c.PrimaryResources == nil {
		c.PrimaryResources = []idos.ResourceRefIDO{}
	}
	if c.SupplementaryResources == nil {
		c.SupplementaryResources = []idos.ResourceRefIDO{}
	}
	if c.OptionalOpenCourses == nil {
		c.OptionalOpenCourses = []idos.ResourceRefIDO{}
	}
}

func validateCourseWeeks(c *idos.CourseIDO, prefix string, tax idos.TaxonomiesIDO, lessonCourse map[string]string) error {
	var summedHours float64
	for i := range c.Weeks {
		w := &c.Weeks[i]
		if err := validateWeek(c.ID, prefix, i, w, tax, lessonCourse); err != nil {
			return err
		}
		summedHours += w.EstimatedHours
	}
	if len(c.Weeks) != c.DurationWeeks || math.Abs(summedHours-c.TotalHours) > 0.01 {
		return validationErr(
			prefix,
			"hour/week mismatch: declared %dw/%.2fh, got %dw/%.2fh",
			c.DurationWeeks, c.TotalHours, len(c.Weeks), summedHours,
		)
	}
	return nil
}

func validateWeek(courseID, prefix string, idx int, w *idos.WeekIDO, tax idos.TaxonomiesIDO, lessonCourse map[string]string) error {
	if err := validateWeekHeader(prefix, idx, w); err != nil {
		return err
	}
	var lessonHours float64
	for j := range w.Lessons {
		hrs, err := validateLesson(courseID, prefix, w.Week, j, &w.Lessons[j], tax, lessonCourse)
		if err != nil {
			return err
		}
		lessonHours += hrs
	}
	if lessonHours > 0 && math.Abs(lessonHours-w.EstimatedHours) > 0.01 {
		return validationErr(
			fmt.Sprintf("%s.week[%d]", prefix, w.Week),
			"lesson hours mismatch: declared %.2fh, lessons sum to %.2fh",
			w.EstimatedHours, lessonHours,
		)
	}
	return nil
}

func validateWeekHeader(prefix string, idx int, w *idos.WeekIDO) error {
	if w.Week < 1 {
		return validationErr(fmt.Sprintf("%s.weeks[%d].week", prefix, idx), "must be >= 1")
	}
	if strings.TrimSpace(w.Theme) == "" {
		return validationErr(fmt.Sprintf("%s.weeks[%d].theme", prefix, idx), "must not be empty")
	}
	if w.EstimatedHours <= 0 {
		return validationErr(fmt.Sprintf("%s.weeks[%d].estimated_hours", prefix, idx), "must be > 0")
	}
	if len(w.Lessons) == 0 && len(w.Objectives) > 0 {
		w.Lessons = w.Objectives
	}
	w.Objectives = nil
	if len(w.Lessons) == 0 {
		return validationErr(fmt.Sprintf("%s.weeks[%d].lessons", prefix, idx), "must have at least 1 lesson")
	}
	return nil
}

func validateLesson(courseID, prefix string, weekNum, idx int, l *idos.LessonIDO, tax idos.TaxonomiesIDO, lessonCourse map[string]string) (float64, error) {
	if strings.TrimSpace(l.ID) == "" {
		return 0, validationErr(fmt.Sprintf("%s.week[%d].lessons[%d].id", prefix, weekNum, idx), "must not be empty")
	}
	if _, dup := lessonCourse[l.ID]; dup {
		return 0, validationErr(prefix, "duplicate lesson/objective id %q", l.ID)
	}
	lessonCourse[l.ID] = courseID

	if strings.TrimSpace(l.Title) == "" {
		return 0, validationErr(fmt.Sprintf("%s.lesson[%s].title", prefix, l.ID), "must not be empty")
	}
	if strings.TrimSpace(l.Checkpoint) == "" {
		return 0, validationErr(fmt.Sprintf("%s.lesson[%s].checkpoint", prefix, l.ID), "must not be empty")
	}

	normalizeLessonSlices(l)
	if err := validateExercises(prefix, l.ID, l.Exercises, tax); err != nil {
		return 0, err
	}

	if l.EstimatedHours == nil {
		return 0, nil
	}
	if *l.EstimatedHours <= 0 {
		return 0, validationErr(fmt.Sprintf("%s.lesson[%s].estimated_hours", prefix, l.ID), "must be > 0")
	}
	return *l.EstimatedHours, nil
}

func normalizeLessonSlices(l *idos.LessonIDO) {
	if l.Readings == nil {
		l.Readings = []idos.ResourceRefIDO{}
	}
	if l.OptionalOpenCourses == nil {
		l.OptionalOpenCourses = []idos.ResourceRefIDO{}
	}
	if l.Videos == nil {
		l.Videos = []idos.VideoIDO{}
	}
	if l.Exercises == nil {
		l.Exercises = []idos.ExerciseIDO{}
	}
}

func validateExercises(prefix, lessonID string, exercises []idos.ExerciseIDO, tax idos.TaxonomiesIDO) error {
	for _, ex := range exercises {
		if _, ok := tax.ExerciseTypes[ex.Type]; !ok {
			return validationErr(fmt.Sprintf("%s.lesson[%s].exercises", prefix, lessonID), "unknown exercise type %q", ex.Type)
		}
		if strings.TrimSpace(ex.Ref) == "" {
			return validationErr(fmt.Sprintf("%s.lesson[%s].exercises", prefix, lessonID), "exercise ref must not be empty")
		}
	}
	return nil
}

func validatePrereqDAG(courseByID map[string]*idos.CourseIDO) error {
	state := make(map[string]uint8, len(courseByID))
	for id := range courseByID {
		if err := visitPrereqNode(id, courseByID, state); err != nil {
			return err
		}
	}
	return nil
}

func visitPrereqNode(id string, courseByID map[string]*idos.CourseIDO, state map[string]uint8) error {
	if state[id] == 2 {
		return nil
	}
	if state[id] == 1 {
		return validationErr("course["+id+"].prerequisites", "prerequisite cycle detected at %q", id)
	}
	state[id] = 1
	for _, prereq := range courseByID[id].Prerequisites {
		if _, ok := courseByID[prereq]; !ok {
			return validationErr("course["+id+"].prerequisites", "unknown prerequisite %q", prereq)
		}
		if err := visitPrereqNode(prereq, courseByID, state); err != nil {
			return err
		}
	}
	state[id] = 2
	return nil
}
