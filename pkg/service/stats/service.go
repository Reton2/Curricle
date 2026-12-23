package stats

import (
	"context"
	"math"
	"time"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
)

// Service implements domain.StatsService by aggregating across domain services.
type Service struct {
	curriculum  domain.CurriculumService
	progress    domain.ProgressService
	sessions    domain.SessionService
	stopwatches domain.StopwatchService
}

// New constructs a domain.StatsService from already-constructed domain services.
func New(
	curr domain.CurriculumService,
	prog domain.ProgressService,
	sess domain.SessionService,
	sw domain.StopwatchService,
) domain.StatsService {
	return &Service{
		curriculum:  curr,
		progress:    prog,
		sessions:    sess,
		stopwatches: sw,
	}
}

// Get computes program-wide and per-course completion, study time, prerequisite state, and nextUp lesson.
func (s *Service) Get(ctx context.Context) (dtos.ProgramStats, error) {
	prog := s.curriculum.Program()
	courses := s.curriculum.Courses()

	progressRows, err := s.progress.List(ctx, "")
	if err != nil {
		return dtos.ProgramStats{}, err
	}
	sessionRows, err := s.sessions.List(ctx, "")
	if err != nil {
		return dtos.ProgramStats{}, err
	}
	timerRows, err := s.stopwatches.List(ctx, "")
	if err != nil {
		return dtos.ProgramStats{}, err
	}

	statusByLesson, reviewCount := indexLessonStatuses(progressRows)
	minutesByCourse, totalMinutes := sumMinutesByCourse(sessionRows)
	agg := buildCourseStats(courses, statusByLesson, minutesByCourse)
	applyPrereqReadiness(courses, agg.courses, agg.byID)

	return dtos.ProgramStats{
		ProgramID:     prog.ID,
		ProgramTitle:  prog.Title,
		TotalCourses:  len(courses),
		DoneCourses:   agg.doneCourses,
		TotalLessons:  agg.totalLessons,
		DoneLessons:   agg.totalDone,
		ReviewCount:   reviewCount,
		TotalHours:    agg.totalHours,
		CompletionPct: roundPct(agg.totalDone, agg.totalLessons),
		TotalMinutes:  totalMinutes,
		ActiveTimers:  len(timerRows),
		NextUp:        findNextUp(courses, statusByLesson, timerRows),
		Courses:       agg.courses,
	}, nil
}

type courseAggregate struct {
	courses      []dtos.CourseStats
	byID         map[string]dtos.CourseStats
	totalLessons int
	totalDone    int
	doneCourses  int
	totalHours   float64
}

func indexLessonStatuses(rows []dtos.ObjectiveProgress) (map[string]dtos.ObjectiveStatus, int) {
	out := make(map[string]dtos.ObjectiveStatus, len(rows))
	reviewCount := 0
	for _, p := range rows {
		out[p.ObjectiveID] = p.Status
		if p.Status == dtos.StatusReview {
			reviewCount++
		}
	}
	return out, reviewCount
}

func sumMinutesByCourse(rows []dtos.StudySession) (map[string]int, int) {
	byCourse := make(map[string]int)
	total := 0
	for _, sess := range rows {
		byCourse[sess.CourseID] += sess.Minutes
		total += sess.Minutes
	}
	return byCourse, total
}

func buildCourseStats(
	courses []dtos.Course,
	statusByLesson map[string]dtos.ObjectiveStatus,
	minutesByCourse map[string]int,
) courseAggregate {
	agg := courseAggregate{
		courses: make([]dtos.CourseStats, 0, len(courses)),
		byID:    make(map[string]dtos.CourseStats, len(courses)),
	}
	for _, c := range courses {
		cs, isDone := computeSingleCourseStats(c, statusByLesson, minutesByCourse[c.ID])
		if isDone {
			agg.doneCourses++
		}
		agg.totalLessons += cs.TotalLessons
		agg.totalDone += cs.DoneLessons
		agg.totalHours += c.TotalHours
		agg.byID[c.ID] = cs
		agg.courses = append(agg.courses, cs)
	}
	return agg
}

func computeSingleCourseStats(
	c dtos.Course,
	statusByLesson map[string]dtos.ObjectiveStatus,
	loggedMinutes int,
) (dtos.CourseStats, bool) {
	total, done, inProg, review := 0, 0, 0, 0
	for _, w := range c.Weeks {
		for _, l := range w.Lessons {
			total++
			switch statusByLesson[l.ID] {
			case dtos.StatusDone:
				done++
			case dtos.StatusInProgress:
				inProg++
			case dtos.StatusReview:
				review++
			}
		}
	}
	prereqs := c.Prerequisites
	if prereqs == nil {
		prereqs = []string{}
	}
	isDone := total > 0 && done == total
	return dtos.CourseStats{
		CourseID:       c.ID,
		Slug:           c.Slug,
		Title:          c.Title,
		Track:          c.Track,
		Plan:           c.Plan,
		Level:          c.Level,
		Tier:           c.Tier,
		DurationWeeks:  c.DurationWeeks,
		Prerequisites:  prereqs,
		TotalLessons:   total,
		DoneLessons:    done,
		InProgress:     inProg,
		NeedsReview:    review,
		CompletionPct:  roundPct(done, total),
		LoggedMinutes:  loggedMinutes,
		EstimatedHours: c.TotalHours,
		PrereqsMet:     true,
		PrereqState:    dtos.PrereqNone,
		MissingPrereqs: []string{},
	}, isDone
}

func applyPrereqReadiness(courses []dtos.Course, stats []dtos.CourseStats, byID map[string]dtos.CourseStats) {
	for i, c := range courses {
		if len(c.Prerequisites) == 0 {
			stats[i].PrereqState = dtos.PrereqNone
			stats[i].PrereqsMet = true
			continue
		}
		missing, anyProgress := evaluatePrereqs(c.Prerequisites, byID)
		stats[i].MissingPrereqs = missing
		stats[i].PrereqsMet = len(missing) == 0
		switch {
		case len(missing) == 0:
			stats[i].PrereqState = dtos.PrereqMet
		case anyProgress:
			stats[i].PrereqState = dtos.PrereqInProgress
		default:
			stats[i].PrereqState = dtos.PrereqUnmet
		}
	}
}

func evaluatePrereqs(prereqs []string, byID map[string]dtos.CourseStats) ([]string, bool) {
	missing := make([]string, 0)
	anyProgress := false
	for _, pid := range prereqs {
		ps := byID[pid]
		if ps.TotalLessons > 0 && ps.DoneLessons == ps.TotalLessons {
			anyProgress = true
			continue
		}
		if ps.DoneLessons > 0 || ps.InProgress > 0 {
			anyProgress = true
		}
		missing = append(missing, pid)
	}
	return missing, anyProgress
}

func findNextUp(
	courses []dtos.Course,
	statusByLesson map[string]dtos.ObjectiveStatus,
	timerRows []dtos.ActiveTimer,
) *dtos.NextUpLesson {
	timerByLesson := indexTimersByLesson(timerRows)
	if len(timerByLesson) > 0 {
		if found := findFirstLesson(courses, statusByLesson, func(id string, _ dtos.ObjectiveStatus) bool {
			_, ok := timerByLesson[id]
			return ok
		}); found != nil {
			started := timerByLesson[found.LessonID]
			found.TimerStartedAt = &started
			return found
		}
	}
	for _, want := range []dtos.ObjectiveStatus{dtos.StatusInProgress, dtos.StatusReview, dtos.StatusTodo} {
		if found := findFirstLesson(courses, statusByLesson, func(_ string, st dtos.ObjectiveStatus) bool {
			return st == want
		}); found != nil {
			return found
		}
	}
	return nil
}

func indexTimersByLesson(rows []dtos.ActiveTimer) map[string]time.Time {
	out := make(map[string]time.Time, len(rows))
	for _, t := range rows {
		out[t.LessonID] = t.StartedAt
	}
	return out
}

func findFirstLesson(
	courses []dtos.Course,
	statusByLesson map[string]dtos.ObjectiveStatus,
	match func(lessonID string, status dtos.ObjectiveStatus) bool,
) *dtos.NextUpLesson {
	for _, c := range courses {
		for _, w := range c.Weeks {
			for _, l := range w.Lessons {
				st := lessonStatus(statusByLesson, l.ID)
				if match(l.ID, st) {
					return &dtos.NextUpLesson{
						CourseSlug:  c.Slug,
						CourseID:    c.ID,
						CourseTitle: c.Title,
						Week:        w.Week,
						LessonID:    l.ID,
						LessonTitle: l.Title,
						Status:      st,
					}
				}
			}
		}
	}
	return nil
}

func lessonStatus(statusByLesson map[string]dtos.ObjectiveStatus, lessonID string) dtos.ObjectiveStatus {
	if st := statusByLesson[lessonID]; st != "" {
		return st
	}
	return dtos.StatusTodo
}

func roundPct(done, total int) float64 {
	if total == 0 {
		return 0
	}
	return math.Round((float64(done)/float64(total))*1000) / 10
}
