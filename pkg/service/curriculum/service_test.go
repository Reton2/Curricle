package curriculum

import (
	"errors"
	"testing"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/domain/mocks"
	"github.com/Reton2/Curricle/pkg/idos"
)

func TestCurriculumServiceWithMocks(t *testing.T) {
	repoMock := mocks.NewMockCurriculumRepository(t)
	repoMock.EXPECT().Program().Return(idos.ProgramIDO{ID: "demo", Title: "Demo"})
	repoMock.EXPECT().CourseBySlug("math-101").Return(idos.CourseIDO{ID: "c1", Slug: "math-101"}, nil)
	repoMock.EXPECT().CourseBySlug("missing").Return(idos.CourseIDO{}, domain.ErrNotFound)

	svc := New(repoMock)
	if svc.Program().ID != "demo" {
		t.Fatalf("unexpected program: %+v", svc.Program())
	}
	c, err := svc.CourseBySlug("math-101")
	if err != nil || c.ID != "c1" {
		t.Fatalf("CourseBySlug failed: %+v, err=%v", c, err)
	}
	if _, err := svc.CourseBySlug("missing"); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("expected ErrNotFound, got %v", err)
	}
}
