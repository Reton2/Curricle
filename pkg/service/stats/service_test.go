package stats

import (
	"context"
	"testing"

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
