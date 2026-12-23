package stopwatch

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/rest/respond"
)

// Handler serves persistent per-lesson stopwatch endpoints.
type Handler struct {
	svc domain.StopwatchService
}

// NewHandler constructs a stopwatch Handler backed by the given StopwatchService.
func NewHandler(svc domain.StopwatchService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts stopwatch endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	group := rg.Group("/timers")
	group.GET("", h.List)
	group.POST("", h.Start)
	group.DELETE("/:lessonId", h.Stop)
}

// List godoc
// @Summary      List active stopwatches
// @Description  Returns currently running lesson stopwatches, optionally filtered by courseId
// @Tags         stopwatch
// @Produce      json
// @Param        courseId  query     string  false  "Optional course ID filter"
// @Success      200       {object}  dtos.TimersListResponse
// @Failure      500       {object}  dtos.ErrorResponse
// @Router       /timers [get]
func (h *Handler) List(c *gin.Context) {
	rows, err := h.svc.List(c.Request.Context(), c.Query("courseId"))
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.TimersListResponse{Timers: rows})
}

// Start godoc
// @Summary      Start lesson stopwatch
// @Description  Starts or resets a persistent stopwatch for a lesson
// @Tags         stopwatch
// @Accept       json
// @Produce      json
// @Param        body  body      dtos.StartTimerRequest  true  "Timer start payload"
// @Success      201   {object}  dtos.TimerStartedResponse
// @Failure      400   {object}  dtos.ErrorResponse
// @Failure      500   {object}  dtos.ErrorResponse
// @Router       /timers [post]
func (h *Handler) Start(c *gin.Context) {
	var req dtos.StartTimerRequest
	if !respond.BindJSON(c, &req) {
		return
	}
	timer, err := h.svc.Start(c.Request.Context(), req)
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusCreated, dtos.TimerStartedResponse{Timer: timer})
}

// Stop godoc
// @Summary      Stop lesson stopwatch
// @Description  Atomically stops an active lesson stopwatch and logs the elapsed study session
// @Tags         stopwatch
// @Produce      json
// @Param        lessonId     path      string  true   "Lesson ID"
// @Param        sessionDate  query     string  false  "Optional session date (YYYY-MM-DD)"
// @Success      200          {object}  dtos.StopTimerResult
// @Failure      400          {object}  dtos.ErrorResponse
// @Failure      404          {object}  dtos.ErrorResponse
// @Failure      500          {object}  dtos.ErrorResponse
// @Router       /timers/{lessonId} [delete]
func (h *Handler) Stop(c *gin.Context) {
	res, err := h.svc.Stop(c.Request.Context(), dtos.StopTimerRequest{
		LessonID:    c.Param("lessonId"),
		SessionDate: c.Query("sessionDate"),
	})
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, res)
}
