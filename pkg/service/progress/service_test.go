package progress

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

func TestProgressUpsertWithMocks(t *testing.T) {
	currMock := mocks.NewMockCurriculumRepository(t)
	repoMock := mocks.NewMockProgressRepository(t)

	currMock.EXPECT().Program().Return(idos.ProgramIDO{ID: "demo-foundations"})
	currMock.EXPECT().LessonCourseID("demo-101-w01-l1").Return("demo-101", true)

	now := time.Date(2026, 12, 23, 12, 0, 0, 0, time.UTC)
	conf := 5
	repoMock.EXPECT().UpsertProgress(mock.Anything, mock.MatchedBy(func(p idos.ObjectiveProgressIDO) bool {
		return p.ProgramID == "demo-foundations" &&
			p.CourseID == "demo-101" &&
			p.ObjectiveID == "demo-101-w01-l1" &&
			p.Status == "done" &&
			p.CompletedAt != nil
	})).Return(idos.ObjectiveProgressIDO{
		ProgramID:   "demo-foundations",
		CourseID:    "demo-101",
		ObjectiveID: "demo-101-w01-l1",
		Status:      "done",
		Confidence:  &conf,
		UpdatedAt:   now.Unix(),
	}, nil)

	svc := &Service{
		curriculum: currMock,
		repo:       repoMock,
		now:        func() time.Time { return now },
	}

	saved, err := svc.Upsert(context.Background(), dtos.UpsertProgressRequest{
		ObjectiveID: "demo-101-w01-l1",
		Status:      dtos.StatusDone,
		Confidence:  &conf,
	})
	if err != nil {
		t.Fatalf("Upsert failed: %v", err)
	}
	if saved.Status != dtos.StatusDone || saved.Confidence == nil || *saved.Confidence != 5 {
		t.Fatalf("unexpected saved progress: %+v", saved)
	}
}

func TestProgressUpsertRejectsUnknownLesson(t *testing.T) {
	currMock := mocks.NewMockCurriculumRepository(t)
	repoMock := mocks.NewMockProgressRepository(t)

	currMock.EXPECT().LessonCourseID("bad-lesson").Return("", false)

	svc := New(currMock, repoMock)
	_, err := svc.Upsert(context.Background(), dtos.UpsertProgressRequest{
		ObjectiveID: "bad-lesson",
		Status:      dtos.StatusDone,
	})
	if !errors.Is(err, domain.ErrInvalidInput) {
		t.Fatalf("expected ErrInvalidInput, got %v", err)
	}
}
