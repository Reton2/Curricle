package stopwatch

import (
	"context"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/pkg/idos"
	"github.com/Reton2/Curricle/pkg/service/validate"
)

// Service implements domain.StopwatchService.
type Service struct {
	curriculum domain.CurriculumRepository
	repo       domain.StopwatchRepository
	now        func() time.Time
}

// New constructs a domain.StopwatchService.
func New(curr domain.CurriculumRepository, repo domain.StopwatchRepository) domain.StopwatchService {
	return &Service{
		curriculum: curr,
		repo:       repo,
		now:        func() time.Time { return time.Now().UTC() },
	}
}

func (s *Service) List(ctx context.Context, courseID string) ([]dtos.ActiveTimer, error) {
	rows, err := s.repo.ListTimers(ctx, s.curriculum.Program().ID, strings.TrimSpace(courseID))
	if err != nil {
		return nil, err
	}
	return idos.ToDTOs[dtos.ActiveTimer](rows), nil
}

func (s *Service) Start(ctx context.Context, req dtos.StartTimerRequest) (dtos.ActiveTimer, error) {
	courseID, err := validate.ResolveLessonCourse(s.curriculum, req.LessonID, "lessonId")
	if err != nil {
		return dtos.ActiveTimer{}, err
	}

	ido := (idos.ActiveTimerIDO{}).FromDTO(dtos.ActiveTimer{
		ProgramID: s.curriculum.Program().ID,
		LessonID:  req.LessonID,
		CourseID:  courseID,
		StartedAt: s.now(),
	})
	saved, err := s.repo.StartTimer(ctx, ido)
	if err != nil {
		return dtos.ActiveTimer{}, err
	}
	return saved.ToDTO(), nil
}

func (s *Service) Stop(ctx context.Context, req dtos.StopTimerRequest) (dtos.StopTimerResult, error) {
	if err := validate.ID("lessonId", req.LessonID); err != nil {
		return dtos.StopTimerResult{}, err
	}
	sessionDate := strings.TrimSpace(req.SessionDate)
	if sessionDate == "" {
		sessionDate = s.now().Format("2006-01-02")
	} else if !validate.DatePattern.MatchString(sessionDate) {
		return dtos.StopTimerResult{}, fmt.Errorf("%w: sessionDate must be YYYY-MM-DD", domain.ErrInvalidInput)
	}

	now := s.now()
	var elapsed int
	saved, err := s.repo.StopTimerAndCreateSession(ctx, s.curriculum.Program().ID, req.LessonID, func(timer idos.ActiveTimerIDO) idos.StudySessionIDO {
		startedAt := time.Unix(timer.StartedAt, 0).UTC()
		elapsed = int(math.Round(now.Sub(startedAt).Minutes()))
		if elapsed < 1 {
			elapsed = 1
		}
		if elapsed > 720 {
			elapsed = 720
		}
		return (idos.StudySessionIDO{}).FromDTO(dtos.StudySession{
			ProgramID:   timer.ProgramID,
			CourseID:    timer.CourseID,
			LessonID:    timer.LessonID,
			Minutes:     elapsed,
			SessionDate: sessionDate,
			Notes:       nil,
			CreatedAt:   now,
		})
	})
	if err != nil {
		return dtos.StopTimerResult{}, err
	}
	return dtos.StopTimerResult{
		Saved:          saved.ToDTO(),
		ElapsedMinutes: elapsed,
	}, nil
}
