package stats

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/mock"

	"github.com/Reton2/Curricle/pkg/domain/mocks"
	"github.com/Reton2/Curricle/pkg/dtos"
)

func TestStatsAggregatesDomainServicesWithMocks(t *testing.T) {
	currMock := mocks.NewMockCurriculumService(t)
	progMock := mocks.NewMockProgressService(t)
	sessMock := mocks.NewMockSessionService(t)
	swMock := mocks.NewMockStopwatchService(t)

	currMock.EXPECT().Program().Return(dtos.Program{ID: "demo", Title: "Demo"})
	currMock.EXPECT().Courses().Return([]dtos.Course{
		{
			ID:         "c1",
			Slug:       "c1",
			Title:      "Course 1",
			TotalHours: 4,
			Weeks: []dtos.Week{{
				Week:    1,
				Lessons: []dtos.Lesson{{ID: "c1-l1"}, {ID: "c1-l2"}},
			}},
		},
		{
			ID:            "c2",
			Slug:          "c2",
			Title:         "Course 2",
			TotalHours:    6,
			Prerequisites: []string{"c1"},
			Weeks: []dtos.Week{{
				Week:    1,
				Lessons: []dtos.Lesson{{ID: "c2-l1"}},
			}},
		},
	})
	progMock.EXPECT().List(mock.Anything, "").Return([]dtos.ObjectiveProgress{
		{CourseID: "c1", ObjectiveID: "c1-l1", Status: dtos.StatusDone},
		{CourseID: "c1", ObjectiveID: "c1-l2", Status: dtos.StatusDone},
	}, nil)
	sessMock.EXPECT().List(mock.Anything, "").Return([]dtos.StudySession{
		{CourseID: "c1", LessonID: "c1-l1", Minutes: 90},
	}, nil)
	swMock.EXPECT().List(mock.Anything, "").Return([]dtos.ActiveTimer{
		{CourseID: "c2", LessonID: "c2-l1"},
	}, nil)

	svc := New(currMock, progMock, sessMock, swMock)
	summary, err := svc.Get(context.Background())
	if err != nil {
		t.Fatalf("Get failed: %v", err)
	}
	if summary.DoneCourses != 1 || summary.DoneLessons != 2 || summary.TotalMinutes != 90 || summary.ActiveTimers != 1 {
		t.Fatalf("unexpected summary: %+v", summary)
	}
	if !summary.Courses[1].PrereqsMet || summary.Courses[1].PrereqState != dtos.PrereqMet {
		t.Fatalf("expected c2 prereqs to be met since c1 is done, got %+v", summary.Courses[1])
	}
	if summary.NextUp == nil || summary.NextUp.LessonID != "c2-l1" {
		t.Fatalf("expected NextUp to be c2-l1, got %+v", summary.NextUp)
	}
}

func TestFindNextUpPriority(t *testing.T) {
	courses := []dtos.Course{
		{
			ID:    "c1",
			Slug:  "c1",
			Title: "Course 1",
			Weeks: []dtos.Week{{
				Week: 1,
				Lessons: []dtos.Lesson{
					{ID: "l-todo", Title: "Todo"},
					{ID: "l-review", Title: "Review"},
					{ID: "l-inprog", Title: "In Progress"},
					{ID: "l-timer", Title: "Timed"},
					{ID: "l-done", Title: "Done"},
				},
			}},
		},
	}

	fullStatuses := map[string]dtos.ObjectiveStatus{
		"l-todo":   dtos.StatusTodo,
		"l-review": dtos.StatusReview,
		"l-inprog": dtos.StatusInProgress,
		"l-timer":  dtos.StatusTodo,
		"l-done":   dtos.StatusDone,
	}

	t.Run("active timer wins over in_progress, review, and todo", func(t *testing.T) {
		startedAt := time.Date(2026, 12, 23, 22, 0, 0, 0, time.UTC)
		got := findNextUp(courses, fullStatuses, []dtos.ActiveTimer{{
			CourseID:  "c1",
			LessonID:  "l-timer",
			StartedAt: startedAt,
		}})
		if got == nil || got.LessonID != "l-timer" {
			t.Fatalf("expected l-timer, got %+v", got)
		}
		if got.TimerStartedAt == nil || !got.TimerStartedAt.Equal(startedAt) {
			t.Fatalf("expected TimerStartedAt %v, got %v", startedAt, got.TimerStartedAt)
		}
	})

	t.Run("in_progress wins over review and todo", func(t *testing.T) {
		got := findNextUp(courses, fullStatuses, nil)
		if got == nil || got.LessonID != "l-inprog" {
			t.Fatalf("expected l-inprog, got %+v", got)
		}
	})

	t.Run("review wins over todo", func(t *testing.T) {
		statuses := map[string]dtos.ObjectiveStatus{
			"l-todo":   dtos.StatusTodo,
			"l-review": dtos.StatusReview,
			"l-inprog": dtos.StatusDone,
			"l-timer":  dtos.StatusDone,
			"l-done":   dtos.StatusDone,
		}
		got := findNextUp(courses, statuses, nil)
		if got == nil || got.LessonID != "l-review" || got.Status != dtos.StatusReview {
			t.Fatalf("expected l-review, got %+v", got)
		}
	})

	t.Run("falls back to first todo", func(t *testing.T) {
		statuses := map[string]dtos.ObjectiveStatus{
			"l-review": dtos.StatusDone,
			"l-inprog": dtos.StatusDone,
			"l-timer":  dtos.StatusDone,
			"l-done":   dtos.StatusDone,
		}
		got := findNextUp(courses, statuses, nil)
		if got == nil || got.LessonID != "l-todo" || got.Status != dtos.StatusTodo {
			t.Fatalf("expected l-todo, got %+v", got)
		}
	})

	t.Run("returns nil when all lessons are done and no timer is active", func(t *testing.T) {
		statuses := map[string]dtos.ObjectiveStatus{
			"l-todo":   dtos.StatusDone,
			"l-review": dtos.StatusDone,
			"l-inprog": dtos.StatusDone,
			"l-timer":  dtos.StatusDone,
			"l-done":   dtos.StatusDone,
		}
		got := findNextUp(courses, statuses, nil)
		if got != nil {
			t.Fatalf("expected nil, got %+v", got)
		}
	})
}
