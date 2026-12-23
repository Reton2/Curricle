package idos

import (
	"time"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// ObjectiveProgressIDO is the internal persistence representation of objective_progress.
type ObjectiveProgressIDO struct {
	ProgramID   string `gorm:"column:program_id;primaryKey;not null;index:idx_progress_program_course,priority:1"`
	ObjectiveID string `gorm:"column:objective_id;primaryKey;not null"`
	CourseID    string `gorm:"column:course_id;not null;index:idx_progress_program_course,priority:2"`
	Status      string `gorm:"column:status;not null;default:todo"`
	Confidence  *int   `gorm:"column:confidence"`
	CompletedAt *int64 `gorm:"column:completed_at"`
	UpdatedAt   int64  `gorm:"column:updated_at;not null"`
}

func (ObjectiveProgressIDO) TableName() string { return "objective_progress" }

func (m ObjectiveProgressIDO) ToDTO() dtos.ObjectiveProgress {
	var completed *time.Time
	if m.CompletedAt != nil {
		t := time.Unix(*m.CompletedAt, 0).UTC()
		completed = &t
	}
	return dtos.ObjectiveProgress{
		ProgramID:   m.ProgramID,
		ObjectiveID: m.ObjectiveID,
		CourseID:    m.CourseID,
		Status:      dtos.ObjectiveStatus(m.Status),
		Confidence:  m.Confidence,
		CompletedAt: completed,
		UpdatedAt:   time.Unix(m.UpdatedAt, 0).UTC(),
	}
}

func (ObjectiveProgressIDO) FromDTO(d dtos.ObjectiveProgress) ObjectiveProgressIDO {
	var completed *int64
	if d.CompletedAt != nil {
		u := d.CompletedAt.UTC().Unix()
		completed = &u
	}
	return ObjectiveProgressIDO{
		ProgramID:   d.ProgramID,
		ObjectiveID: d.ObjectiveID,
		CourseID:    d.CourseID,
		Status:      string(d.Status),
		Confidence:  d.Confidence,
		CompletedAt: completed,
		UpdatedAt:   d.UpdatedAt.UTC().Unix(),
	}
}

// StudySessionIDO is the internal persistence representation of study_sessions.
type StudySessionIDO struct {
	ID          int64   `gorm:"column:id;primaryKey;autoIncrement"`
	ProgramID   string  `gorm:"column:program_id;not null;index:idx_sessions_program_date,priority:1;index:idx_sessions_program_course,priority:1"`
	CourseID    string  `gorm:"column:course_id;not null;index:idx_sessions_program_course,priority:2"`
	LessonID    string  `gorm:"column:lesson_id;not null"`
	Minutes     int     `gorm:"column:minutes;not null"`
	SessionDate string  `gorm:"column:session_date;not null;index:idx_sessions_program_date,priority:2"`
	Notes       *string `gorm:"column:notes"`
	CreatedAt   int64   `gorm:"column:created_at;not null"`
}

func (StudySessionIDO) TableName() string { return "study_sessions" }

func (m StudySessionIDO) ToDTO() dtos.StudySession {
	return dtos.StudySession{
		ID:          m.ID,
		ProgramID:   m.ProgramID,
		CourseID:    m.CourseID,
		LessonID:    m.LessonID,
		Minutes:     m.Minutes,
		SessionDate: m.SessionDate,
		Notes:       m.Notes,
		CreatedAt:   time.Unix(m.CreatedAt, 0).UTC(),
	}
}

func (StudySessionIDO) FromDTO(d dtos.StudySession) StudySessionIDO {
	return StudySessionIDO{
		ID:          d.ID,
		ProgramID:   d.ProgramID,
		CourseID:    d.CourseID,
		LessonID:    d.LessonID,
		Minutes:     d.Minutes,
		SessionDate: d.SessionDate,
		Notes:       d.Notes,
		CreatedAt:   d.CreatedAt.UTC().Unix(),
	}
}

// ActiveTimerIDO is the internal persistence representation of active_timers.
type ActiveTimerIDO struct {
	ProgramID string `gorm:"column:program_id;primaryKey;not null;index:idx_timers_program_course,priority:1"`
	LessonID  string `gorm:"column:lesson_id;primaryKey;not null"`
	CourseID  string `gorm:"column:course_id;not null;index:idx_timers_program_course,priority:2"`
	StartedAt int64  `gorm:"column:started_at;not null"`
}

func (ActiveTimerIDO) TableName() string { return "active_timers" }

func (m ActiveTimerIDO) ToDTO() dtos.ActiveTimer {
	return dtos.ActiveTimer{
		ProgramID: m.ProgramID,
		LessonID:  m.LessonID,
		CourseID:  m.CourseID,
		StartedAt: time.Unix(m.StartedAt, 0).UTC(),
	}
}

func (ActiveTimerIDO) FromDTO(d dtos.ActiveTimer) ActiveTimerIDO {
	return ActiveTimerIDO{
		ProgramID: d.ProgramID,
		LessonID:  d.LessonID,
		CourseID:  d.CourseID,
		StartedAt: d.StartedAt.UTC().Unix(),
	}
}

// CheckpointLogIDO is the internal persistence representation of checkpoint_logs.
type CheckpointLogIDO struct {
	ID          int64   `gorm:"column:id;primaryKey;autoIncrement"`
	ProgramID   string  `gorm:"column:program_id;not null;index:idx_checkpoints_program_objective,priority:1"`
	ObjectiveID string  `gorm:"column:objective_id;not null;index:idx_checkpoints_program_objective,priority:2"`
	Passed      bool    `gorm:"column:passed;not null;default:false"`
	Reflection  *string `gorm:"column:reflection"`
	LoggedAt    int64   `gorm:"column:logged_at;not null"`
}

func (CheckpointLogIDO) TableName() string { return "checkpoint_logs" }

func (m CheckpointLogIDO) ToDTO() dtos.CheckpointLog {
	return dtos.CheckpointLog{
		ID:          m.ID,
		ProgramID:   m.ProgramID,
		ObjectiveID: m.ObjectiveID,
		Passed:      m.Passed,
		Reflection:  m.Reflection,
		LoggedAt:    time.Unix(m.LoggedAt, 0).UTC(),
	}
}

func (CheckpointLogIDO) FromDTO(d dtos.CheckpointLog) CheckpointLogIDO {
	return CheckpointLogIDO{
		ID:          d.ID,
		ProgramID:   d.ProgramID,
		ObjectiveID: d.ObjectiveID,
		Passed:      d.Passed,
		Reflection:  d.Reflection,
		LoggedAt:    d.LoggedAt.UTC().Unix(),
	}
}
