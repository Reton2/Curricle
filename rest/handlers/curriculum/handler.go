package curriculum

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/Reton2/Curricle/pkg/domain"
	"github.com/Reton2/Curricle/pkg/dtos"
	"github.com/Reton2/Curricle/rest/respond"
)

// Handler serves read-only curriculum catalog endpoints (program, courses, resources).
type Handler struct {
	svc domain.CurriculumService
}

// NewHandler constructs a curriculum Handler backed by the given CurriculumService.
func NewHandler(svc domain.CurriculumService) *Handler {
	return &Handler{svc: svc}
}

// RegisterRoutes mounts all curriculum endpoints onto the given Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/program", h.GetProgram)
	rg.GET("/courses", h.ListCourses)
	rg.GET("/courses/:slug", h.GetCourseBySlug)
	rg.GET("/resources", h.ListResources)
}

// GetProgram godoc
// @Summary      Get program metadata
// @Description  Returns program metadata, taxonomies, pacing profiles, and course dependency order
// @Tags         curriculum
// @Produce      json
// @Success      200  {object}  dtos.ProgramResponse
// @Router       /program [get]
func (h *Handler) GetProgram(c *gin.Context) {
	c.JSON(http.StatusOK, dtos.ProgramResponse{Program: h.svc.Program()})
}

// ListCourses godoc
// @Summary      List courses
// @Description  Returns all courses in program dependency order
// @Tags         curriculum
// @Produce      json
// @Success      200  {object}  dtos.CoursesResponse
// @Router       /courses [get]
func (h *Handler) ListCourses(c *gin.Context) {
	c.JSON(http.StatusOK, dtos.CoursesResponse{Courses: h.svc.Courses()})
}

// GetCourseBySlug godoc
// @Summary      Get course by slug
// @Description  Returns full syllabus details (weeks, lessons, resources, capstone) for a course
// @Tags         curriculum
// @Produce      json
// @Param        slug  path      string  true  "Course slug"
// @Success      200   {object}  dtos.CourseResponse
// @Failure      404   {object}  dtos.ErrorResponse
// @Router       /courses/{slug} [get]
func (h *Handler) GetCourseBySlug(c *gin.Context) {
	course, err := h.svc.CourseBySlug(c.Param("slug"))
	if err != nil {
		respond.ServiceError(c, err)
		return
	}
	c.JSON(http.StatusOK, dtos.CourseResponse{Course: course})
}

// ListResources godoc
// @Summary      List indexed resources
// @Description  Returns all referenced books, papers, open courses, and video series sorted by priority
// @Tags         curriculum
// @Produce      json
// @Success      200  {object}  dtos.ResourcesResponse
// @Router       /resources [get]
func (h *Handler) ListResources(c *gin.Context) {
	c.JSON(http.StatusOK, dtos.ResourcesResponse{Resources: h.svc.Resources()})
}
