package session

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

func TestSessionCreateAndValidationWithMocks(t *testing.T) {
	currMock := mocks.NewMockCurriculumRepository(t)
	repoMock := mocks.NewMockSessionRepository(t)

	currMock.EXPECT().Program().Return(idos.ProgramIDO{ID: "demo"})
	currMock.EXPECT().LessonCourseID("c1-l1").Return("c1", true)

	now := time.Date(2026, 12, 23, 12, 0, 0, 0, time.UTC)
	repoMock.EXPECT().CreateSession(mock.Anything, mock.Anything).Return(idos.StudySessionIDO{
		ID:          7,
		ProgramID:   "demo",
		CourseID:    "c1",
		LessonID:    "c1-l1",
		Minutes:     45,
		SessionDate: "2026-12-23",
		CreatedAt:   now.Unix(),
	}, nil).Once()

	svc := &Service{curriculum: currMock, repo: repoMock, now: func() time.Time { return now }}
	saved, err := svc.Create(context.Background(), dtos.SessionRequest{
		LessonID:    "c1-l1",
		Minutes:     45,
		SessionDate: "2026-12-23",
	})
	if err != nil || saved.ID != 7 || saved.Minutes != 45 {
		t.Fatalf("Create failed: %+v, err=%v", saved, err)
	}

	if _, err := svc.Create(context.Background(), dtos.SessionRequest{
		LessonID:    "c1-l1",
		Minutes:     999,
		SessionDate: "2026-12-23",
	}); !errors.Is(err, domain.ErrInvalidInput) {
		t.Fatalf("expected ErrInvalidInput for minutes=999, got %v", err)
	}
}
