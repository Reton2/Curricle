package domain

import (
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

// CurriculumRepository abstracts read-only access to the loaded curriculum
// (YAML filesystem, archive, or database catalog).
type CurriculumRepository interface {
	Program() idos.ProgramIDO
	Courses() []idos.CourseIDO
	CourseBySlug(slug string) (idos.CourseIDO, error)
	CourseByID(id string) (idos.CourseIDO, error)
	LessonCourseID(lessonID string) (string, bool)
	IndexedResources() []idos.IndexedResourceIDO
}

// CurriculumService serves read-only curriculum catalog DTOs.
type CurriculumService interface {
	Program() dtos.Program
	Courses() []dtos.Course
	CourseBySlug(slug string) (dtos.Course, error)
	CourseByID(id string) (dtos.Course, error)
	Resources() []dtos.IndexedResource
}
