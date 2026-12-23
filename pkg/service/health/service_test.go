package health

import (
	"context"
	"errors"
	"testing"

	"github.com/stretchr/testify/mock"

	"github.com/Reton2/Curricle/pkg/domain/mocks"
	"github.com/Reton2/Curricle/pkg/idos"
)

func TestHealthCheckOKAndFailure(t *testing.T) {
	currMock := mocks.NewMockCurriculumRepository(t)
	repoMock := mocks.NewMockHealthRepository(t)

	currMock.EXPECT().Program().Return(idos.ProgramIDO{ID: "demo"})
	currMock.EXPECT().Courses().Return([]idos.CourseIDO{{ID: "c1"}, {ID: "c2"}})
	repoMock.EXPECT().Ping(mock.Anything).Return(nil).Once()

	svc := New(currMock, repoMock)
	status, err := svc.Check(context.Background())
	if err != nil || status.Status != "ok" || status.Courses != 2 {
		t.Fatalf("unexpected ok health: %+v, err=%v", status, err)
	}

	repoMock.EXPECT().Ping(mock.Anything).Return(errors.New("db down")).Once()
	status, err = svc.Check(context.Background())
	if err == nil || status.Status != "error" {
		t.Fatalf("expected error health, got %+v, err=%v", status, err)
	}
}
