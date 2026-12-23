package validate

import (
	"fmt"
	"regexp"

	"github.com/Reton2/Curricle/pkg/domain"
)

var DatePattern = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}$`)

// ID validates that v is between 1 and 128 characters.
func ID(field, v string) error {
	if len(v) == 0 || len(v) > 128 {
		return fmt.Errorf("%w: %s must be 1..128 characters", domain.ErrInvalidInput, field)
	}
	return nil
}

// ResolveLessonCourse validates lessonID against curr and returns its owning courseID.
func ResolveLessonCourse(curr domain.CurriculumRepository, lessonID, lessonField string) (string, error) {
	if err := ID(lessonField, lessonID); err != nil {
		return "", err
	}
	ownerCourse, ok := curr.LessonCourseID(lessonID)
	if !ok {
		return "", fmt.Errorf("%w: unknown %s %q", domain.ErrInvalidInput, lessonField, lessonID)
	}
	return ownerCourse, nil
}
