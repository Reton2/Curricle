package checkpoint

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/stretchr/testify/mock"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/domain/mocks"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

func TestCheckpointCreateAndValidationWithMocks(t *testing.T) {
	currMock := mocks.NewMockCurriculumRepository(t)
	repoMock := mocks.NewMockCheckpointRepository(t)

	currMock.EXPECT().Program().Return(idos.ProgramIDO{ID: "demo"})
	currMock.EXPECT().LessonCourseID("c1-l1").Return("c1", true)
	currMock.EXPECT().LessonCourseID("missing").Return("", false)

	now := time.Date(2026, 12, 23, 12, 0, 0, 0, time.UTC)
	refl := "Clean proof"
	repoMock.EXPECT().CreateCheckpoint(mock.Anything, mock.Anything).Return(idos.CheckpointLogIDO{
		ID:          3,
		ProgramID:   "demo",
		ObjectiveID: "c1-l1",
		Passed:      true,
		Reflection:  &refl,
		LoggedAt:    now.Unix(),
	}, nil).Once()

	svc := &Service{curriculum: currMock, repo: repoMock, now: func() time.Time { return now }}
	saved, err := svc.Create(context.Background(), dtos.CreateCheckpointRequest{
		ObjectiveID: "c1-l1",
		Passed:      true,
		Reflection:  &refl,
	})
	if err != nil || saved.ID != 3 || !saved.Passed {
		t.Fatalf("Create failed: %+v, err=%v", saved, err)
	}

	if _, err := svc.Create(context.Background(), dtos.CreateCheckpointRequest{
		ObjectiveID: "missing",
		Passed:      true,
	}); !errors.Is(err, domain.ErrInvalidInput) {
		t.Fatalf("expected ErrInvalidInput for unknown objective, got %v", err)
	}
}
