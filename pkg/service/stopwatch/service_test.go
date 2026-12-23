package stopwatch

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/mock"

	"github.com/Reton2/Curricle/pkg/domain/mocks"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
)

func TestStopwatchStopComputesElapsedWithMocks(t *testing.T) {
	currMock := mocks.NewMockCurriculumRepository(t)
	repoMock := mocks.NewMockStopwatchRepository(t)

	t0 := time.Date(2026, 12, 23, 10, 0, 0, 0, time.UTC)
	t1 := t0.Add(37 * time.Minute)

	currMock.EXPECT().Program().Return(idos.ProgramIDO{ID: "demo-foundations"})
	repoMock.EXPECT().StopTimerAndCreateSession(
		mock.Anything,
		"demo-foundations",
		"demo-101-w01-l1",
		mock.AnythingOfType("func(idos.ActiveTimerIDO) idos.StudySessionIDO"),
	).RunAndReturn(func(_ context.Context, programID, lessonID string, build func(idos.ActiveTimerIDO) idos.StudySessionIDO) (idos.StudySessionIDO, error) {
		sess := build(idos.ActiveTimerIDO{
			ProgramID: programID,
			LessonID:  lessonID,
			CourseID:  "demo-101",
			StartedAt: t0.Unix(),
		})
		sess.ID = 42
		return sess, nil
	})

	svc := &Service{
		curriculum: currMock,
		repo:       repoMock,
		now:        func() time.Time { return t1 },
	}

	res, err := svc.Stop(context.Background(), dtos.StopTimerRequest{LessonID: "demo-101-w01-l1"})
	if err != nil {
		t.Fatalf("Stop failed: %v", err)
	}
	if res.ElapsedMinutes != 37 || res.Saved.ID != 42 || res.Saved.Minutes != 37 {
		t.Fatalf("unexpected stop result: %+v", res)
	}
}
