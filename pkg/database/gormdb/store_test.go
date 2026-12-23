package gormdb

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/idos"
)

func TestGormRepositoriesCRUDAndAtomicTimerStop(t *testing.T) {
	db, err := OpenSQLite(":memory:")
	if err != nil {
		t.Fatalf("OpenSQLite failed: %v", err)
	}
	defer db.Close()

	healthRepo := NewHealthRepository(db)
	progRepo := NewProgressRepository(db)
	swRepo := NewStopwatchRepository(db)

	ctx := context.Background()
	if err := healthRepo.Ping(ctx); err != nil {
		t.Fatalf("Ping failed: %v", err)
	}

	const prog = "demo-foundations"
	nowUnix := time.Now().UTC().Unix()
	conf := 4

	savedProg, err := progRepo.UpsertProgress(ctx, idos.ObjectiveProgressIDO{
		ProgramID:   prog,
		ObjectiveID: "demo-101-w01-l1",
		CourseID:    "demo-101",
		Status:      "done",
		Confidence:  &conf,
		CompletedAt: &nowUnix,
		UpdatedAt:   nowUnix,
	})
	if err != nil || savedProg.Status != "done" {
		t.Fatalf("UpsertProgress failed: %+v, err=%v", savedProg, err)
	}

	if _, err := swRepo.StartTimer(ctx, idos.ActiveTimerIDO{
		ProgramID: prog,
		LessonID:  "demo-101-w01-l2",
		CourseID:  "demo-101",
		StartedAt: nowUnix - 1800,
	}); err != nil {
		t.Fatalf("StartTimer failed: %v", err)
	}

	sess, err := swRepo.StopTimerAndCreateSession(ctx, prog, "demo-101-w01-l2", func(tm idos.ActiveTimerIDO) idos.StudySessionIDO {
		return idos.StudySessionIDO{
			ProgramID:   tm.ProgramID,
			CourseID:    tm.CourseID,
			LessonID:    tm.LessonID,
			Minutes:     30,
			SessionDate: "2026-12-23",
			CreatedAt:   nowUnix,
		}
	})
	if err != nil || sess.ID == 0 || sess.Minutes != 30 {
		t.Fatalf("StopTimerAndCreateSession failed: %+v, err=%v", sess, err)
	}

	if _, err := swRepo.StopTimerAndCreateSession(ctx, prog, "demo-101-w01-l2", func(tm idos.ActiveTimerIDO) idos.StudySessionIDO {
		return idos.StudySessionIDO{}
	}); !errors.Is(err, domain.ErrNotFound) {
		t.Fatalf("expected ErrNotFound, got %v", err)
	}
}
