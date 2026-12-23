package yamlfs

import (
	"bytes"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"

	"gopkg.in/yaml.v3"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// Repository implements domain.CurriculumRepository backed by YAML files on disk.
type Repository struct {
	program          idos.ProgramIDO
	courses          []idos.CourseIDO
	indexedResources []idos.IndexedResourceIDO
	courseByID       map[string]int
	courseBySlug     map[string]int
	lessonCourse     map[string]string
}

// Open loads, parses, and validates a curriculum directory containing
// program.yaml and courses/*.yaml, returning a domain.CurriculumRepository.
func Open(dir string) (domain.CurriculumRepository, error) {
	activeDir := ResolveActiveDir(dir)
	pf, err := loadProgramFile(activeDir)
	if err != nil {
		return nil, err
	}

	courses, lessonCourse, resourceUsage, err := loadCourses(filepath.Join(activeDir, "courses"), &pf)
	if err != nil {
		return nil, err
	}

	sortCoursesByDependencyOrder(courses, pf.Program.DependencyOrder)

	courseByID, courseBySlug, coursePtrs, err := buildCourseIndexes(courses)
	if err != nil {
		return nil, err
	}
	if err := validatePrereqDAG(coursePtrs); err != nil {
		return nil, err
	}

	return &Repository{
		program:          pf.Program,
		courses:          courses,
		indexedResources: buildIndexedResources(&pf, resourceUsage),
		courseByID:       courseByID,
		courseBySlug:     courseBySlug,
		lessonCourse:     lessonCourse,
	}, nil
}

func loadProgramFile(activeDir string) (idos.ProgramFileIDO, error) {
	programPath := filepath.Join(activeDir, "program.yaml")
	programRaw, err := os.ReadFile(programPath)
	if err != nil {
		return idos.ProgramFileIDO{}, fmt.Errorf("read program.yaml in %s: %w", activeDir, err)
	}
	var pf idos.ProgramFileIDO
	if err := decodeStrictYAML(programRaw, &pf); err != nil {
		return idos.ProgramFileIDO{}, fmt.Errorf("parse %s: %w", programPath, err)
	}
	if err := validateProgramFile(&pf); err != nil {
		return idos.ProgramFileIDO{}, err
	}
	return pf, nil
}

func loadCourses(coursesDir string, pf *idos.ProgramFileIDO) ([]idos.CourseIDO, map[string]string, map[string][]dtos.ResourceUsage, error) {
	courseFiles, err := listCourseFiles(coursesDir)
	if err != nil {
		return nil, nil, nil, err
	}

	courses := make([]idos.CourseIDO, 0, len(courseFiles))
	lessonCourse := make(map[string]string)
	resourceUsage := make(map[string][]dtos.ResourceUsage)

	for _, file := range courseFiles {
		c, err := loadSingleCourse(filepath.Join(coursesDir, file), file, pf, lessonCourse, resourceUsage)
		if err != nil {
			return nil, nil, nil, err
		}
		courses = append(courses, c)
	}
	return courses, lessonCourse, resourceUsage, nil
}

func loadSingleCourse(
	coursePath, file string,
	pf *idos.ProgramFileIDO,
	lessonCourse map[string]string,
	resourceUsage map[string][]dtos.ResourceUsage,
) (idos.CourseIDO, error) {
	raw, err := os.ReadFile(coursePath)
	if err != nil {
		return idos.CourseIDO{}, fmt.Errorf("read %s: %w", coursePath, err)
	}
	var c idos.CourseIDO
	if err := decodeStrictYAML(raw, &c); err != nil {
		return idos.CourseIDO{}, fmt.Errorf("parse %s: %w", coursePath, err)
	}
	if err := normalizeAndValidateCourse(&c, pf, lessonCourse); err != nil {
		return idos.CourseIDO{}, fmt.Errorf("%s: %w", file, err)
	}
	if err := indexCourseResources(&c, pf.Resources, resourceUsage); err != nil {
		return idos.CourseIDO{}, err
	}
	return c, nil
}

func buildCourseIndexes(courses []idos.CourseIDO) (map[string]int, map[string]int, map[string]*idos.CourseIDO, error) {
	byID := make(map[string]int, len(courses))
	bySlug := make(map[string]int, len(courses))
	ptrs := make(map[string]*idos.CourseIDO, len(courses))
	for i := range courses {
		c := &courses[i]
		if _, dup := byID[c.ID]; dup {
			return nil, nil, nil, validationErr("course.id", "duplicate course id %q", c.ID)
		}
		if _, dup := bySlug[c.Slug]; dup {
			return nil, nil, nil, validationErr("course.slug", "duplicate course slug %q", c.Slug)
		}
		byID[c.ID] = i
		bySlug[c.Slug] = i
		ptrs[c.ID] = c
	}
	return byID, bySlug, ptrs, nil
}

func (r *Repository) Program() idos.ProgramIDO {
	return r.program
}

func (r *Repository) Courses() []idos.CourseIDO {
	return slices.Clone(r.courses)
}

func (r *Repository) CourseBySlug(slug string) (idos.CourseIDO, error) {
	idx, ok := r.courseBySlug[slug]
	if !ok {
		return idos.CourseIDO{}, domain.ErrNotFound
	}
	return r.courses[idx], nil
}

func (r *Repository) CourseByID(id string) (idos.CourseIDO, error) {
	idx, ok := r.courseByID[id]
	if !ok {
		return idos.CourseIDO{}, domain.ErrNotFound
	}
	return r.courses[idx], nil
}

func (r *Repository) LessonCourseID(lessonID string) (string, bool) {
	cid, ok := r.lessonCourse[lessonID]
	return cid, ok
}

func (r *Repository) IndexedResources() []idos.IndexedResourceIDO {
	return slices.Clone(r.indexedResources)
}

func listCourseFiles(coursesDir string) ([]string, error) {
	entries, err := os.ReadDir(coursesDir)
	if err != nil {
		return nil, fmt.Errorf("read courses directory %s: %w", coursesDir, err)
	}
	var files []string
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		name := entry.Name()
		if strings.HasSuffix(name, ".yaml") || strings.HasSuffix(name, ".yml") {
			files = append(files, name)
		}
	}
	sort.Strings(files)
	return files, nil
}

func courseResourceRefs(c *idos.CourseIDO) []idos.ResourceRefIDO {
	refs := make([]idos.ResourceRefIDO, 0, len(c.PrimaryResources)+len(c.SupplementaryResources)+len(c.OptionalOpenCourses))
	refs = append(refs, c.PrimaryResources...)
	refs = append(refs, c.SupplementaryResources...)
	refs = append(refs, c.OptionalOpenCourses...)
	for _, w := range c.Weeks {
		for _, l := range w.Lessons {
			refs = append(refs, l.Readings...)
			refs = append(refs, l.OptionalOpenCourses...)
		}
	}
	return refs
}

func indexCourseResources(c *idos.CourseIDO, resources map[string]idos.ResourceEntryIDO, usage map[string][]dtos.ResourceUsage) error {
	for _, ref := range courseResourceRefs(c) {
		if _, ok := resources[ref.ResourceID]; !ok {
			return validationErr("course["+c.ID+"]", "unresolved resource_id %q", ref.ResourceID)
		}
		if !hasCourseUsage(usage[ref.ResourceID], c.ID) {
			usage[ref.ResourceID] = append(usage[ref.ResourceID], dtos.ResourceUsage{
				CourseID:    c.ID,
				CourseSlug:  c.Slug,
				CourseTitle: c.Title,
			})
		}
	}
	return nil
}

func hasCourseUsage(list []dtos.ResourceUsage, courseID string) bool {
	for _, item := range list {
		if item.CourseID == courseID {
			return true
		}
	}
	return false
}

func sortCoursesByDependencyOrder(courses []idos.CourseIDO, order []string) {
	orderIdx := make(map[string]int, len(order))
	for i, id := range order {
		orderIdx[id] = i
	}
	sort.SliceStable(courses, func(i, j int) bool {
		oi, okI := orderIdx[courses[i].ID]
		if !okI {
			oi = 999
		}
		oj, okJ := orderIdx[courses[j].ID]
		if !okJ {
			oj = 999
		}
		return oi < oj
	})
}

func buildIndexedResources(pf *idos.ProgramFileIDO, usage map[string][]dtos.ResourceUsage) []idos.IndexedResourceIDO {
	out := make([]idos.IndexedResourceIDO, 0, len(pf.Resources))
	for id, res := range pf.Resources {
		priority := 99
		if res.PriorityTier != nil {
			priority = *res.PriorityTier
		} else if kind, ok := pf.Program.Taxonomies.ResourceKinds[res.Kind]; ok && kind.Priority != nil {
			priority = *kind.Priority
		}
		out = append(out, idos.IndexedResourceIDO{
			ID:       id,
			Resource: res,
			Priority: priority,
			UsedBy:   usage[id],
		})
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].Priority != out[j].Priority {
			return out[i].Priority < out[j].Priority
		}
		return out[i].Resource.Title < out[j].Resource.Title
	})
	return out
}

// ResolveActiveDir resolves a directory containing program.yaml directly, or a
// single immediate subdirectory containing program.yaml (e.g. extracted archives).
func ResolveActiveDir(baseDir string) string {
	if fileExists(filepath.Join(baseDir, "program.yaml")) {
		return baseDir
	}
	entries, err := os.ReadDir(baseDir)
	if err != nil {
		return baseDir
	}
	var matches []string
	for _, entry := range entries {
		if entry.IsDir() && fileExists(filepath.Join(baseDir, entry.Name(), "program.yaml")) {
			matches = append(matches, filepath.Join(baseDir, entry.Name()))
		}
	}
	if len(matches) == 1 {
		return matches[0]
	}
	return baseDir
}

func decodeStrictYAML(data []byte, dst any) error {
	dec := yaml.NewDecoder(bytes.NewReader(data))
	dec.KnownFields(true)
	return dec.Decode(dst)
}

func fileExists(p string) bool {
	info, err := os.Stat(p)
	return err == nil && !info.IsDir()
}
