package checkpoint

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/rest/respond"
)

// Handler serves lesson checkpoint attempt and reflection endpoints.
type Handler struct {
	svc domain.CheckpointService
}

// NewHandler constructs a checkpoint Handler backed by the given CheckpointService.
func NewHandler(svc domain.CheckpointService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts checkpoint endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	group := rg.Group("/checkpoints")
	group.GET("", h.List)
	group.POST("", h.Create)
	group.DELETE("/:id", h.Delete)
}

// List godoc
// @Summary      List checkpoint logs
// @Description  Returns checkpoint attempt logs, optionally filtered by courseId or objectiveId
// @Tags         checkpoints
// @Produce      json
// @Param        courseId     query     string  false  "Optional course ID filter"
// @Param        objectiveId  query     string  false  "Optional objective/lesson ID filter"
// @Success      200          {object}  dtos.CheckpointsListResponse
// @Failure      500          {object}  dtos.ErrorResponse
// @Router       /checkpoints [get]
func (h *Handler) List(c *gin.Context) {
	logs, err := h.svc.List(c.Request.Context(), c.Query("courseId"), c.Query("objectiveId"))
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.CheckpointsListResponse{Logs: logs})
}

// Create godoc
// @Summary      Log checkpoint attempt
// @Description  Records a new checkpoint pass/fail attempt and optional reflection
// @Tags         checkpoints
// @Accept       json
// @Produce      json
// @Param        body  body      dtos.CreateCheckpointRequest  true  "Checkpoint payload"
// @Success      201   {object}  dtos.CheckpointSavedResponse
// @Failure      400   {object}  dtos.ErrorResponse
// @Failure      500   {object}  dtos.ErrorResponse
// @Router       /checkpoints [post]
func (h *Handler) Create(c *gin.Context) {
	var req dtos.CreateCheckpointRequest
	if !respond.BindJSON(c, &req) {
		return
	}
	saved, err := h.svc.Create(c.Request.Context(), req)
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusCreated, dtos.CheckpointSavedResponse{Saved: saved})
}

// Delete godoc
// @Summary      Delete checkpoint log
// @Description  Removes a checkpoint log entry by ID
// @Tags         checkpoints
// @Produce      json
// @Param        id   path      int64  true  "Checkpoint log ID"
// @Success      200  {object}  dtos.CheckpointDeletedResponse
// @Failure      400  {object}  dtos.ErrorResponse
// @Failure      404  {object}  dtos.ErrorResponse
// @Failure      500  {object}  dtos.ErrorResponse
// @Router       /checkpoints/{id} [delete]
func (h *Handler) Delete(c *gin.Context) {
	id, ok := respond.ParamID(c, "id")
	if !ok {
		return
	}
	deleted, err := h.svc.Delete(c.Request.Context(), id)
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.CheckpointDeletedResponse{Deleted: deleted})
}
