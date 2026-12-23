package session

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/rest/respond"
)

// Handler serves study session logging and CRUD endpoints.
type Handler struct {
	svc domain.SessionService
}

// NewHandler constructs a session Handler backed by the given SessionService.
func NewHandler(svc domain.SessionService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts study session endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	group := rg.Group("/sessions")
	group.GET("", h.List)
	group.POST("", h.Create)
	group.PATCH("/:id", h.Update)
	group.DELETE("/:id", h.Delete)
}

// List godoc
// @Summary      List study sessions
// @Description  Returns logged study sessions ordered newest first, optionally filtered by courseId
// @Tags         sessions
// @Produce      json
// @Param        courseId  query     string  false  "Optional course ID filter"
// @Success      200       {object}  dtos.SessionsListResponse
// @Failure      500       {object}  dtos.ErrorResponse
// @Router       /sessions [get]
func (h *Handler) List(c *gin.Context) {
	rows, err := h.svc.List(c.Request.Context(), c.Query("courseId"))
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.SessionsListResponse{Sessions: rows})
}

// Create godoc
// @Summary      Log study session
// @Description  Creates a new study session entry
// @Tags         sessions
// @Accept       json
// @Produce      json
// @Param        body  body      dtos.SessionRequest  true  "Study session payload"
// @Success      201   {object}  dtos.SessionSavedResponse
// @Failure      400   {object}  dtos.ErrorResponse
// @Failure      500   {object}  dtos.ErrorResponse
// @Router       /sessions [post]
func (h *Handler) Create(c *gin.Context) {
	var req dtos.SessionRequest
	if !respond.BindJSON(c, &req) {
		return
	}
	saved, err := h.svc.Create(c.Request.Context(), req)
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusCreated, dtos.SessionSavedResponse{Saved: saved})
}

// Update godoc
// @Summary      Update study session
// @Description  Modifies an existing study session by ID
// @Tags         sessions
// @Accept       json
// @Produce      json
// @Param        id    path      int64                true  "Session ID"
// @Param        body  body      dtos.SessionRequest  true  "Updated session payload"
// @Success      200   {object}  dtos.SessionSavedResponse
// @Failure      400   {object}  dtos.ErrorResponse
// @Failure      404   {object}  dtos.ErrorResponse
// @Failure      500   {object}  dtos.ErrorResponse
// @Router       /sessions/{id} [patch]
func (h *Handler) Update(c *gin.Context) {
	id, ok := respond.ParamID(c, "id")
	if !ok {
		return
	}
	var req dtos.SessionRequest
	if !respond.BindJSON(c, &req) {
		return
	}
	saved, err := h.svc.Update(c.Request.Context(), id, req)
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.SessionSavedResponse{Saved: saved})
}

// Delete godoc
// @Summary      Delete study session
// @Description  Removes a study session by ID
// @Tags         sessions
// @Produce      json
// @Param        id   path      int64  true  "Session ID"
// @Success      200  {object}  dtos.SessionDeletedResponse
// @Failure      400  {object}  dtos.ErrorResponse
// @Failure      404  {object}  dtos.ErrorResponse
// @Failure      500  {object}  dtos.ErrorResponse
// @Router       /sessions/{id} [delete]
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
	c.JSON(http.StatusOK, dtos.SessionDeletedResponse{Deleted: deleted})
}
