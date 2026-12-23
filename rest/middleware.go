package rest

import (
	"net/http"
	"net/url"
	"runtime/debug"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/rs/zerolog"
)

// contextLoggerMiddleware attaches a request-scoped zerologger (with method and path)
// into c.Request's context so downstream handlers and services can call zerolog.Ctx(ctx)
// without threading a logger parameter everywhere.
func contextLoggerMiddleware(base zerolog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		reqLogger := base.With().
			Str("method", c.Request.Method).
			Str("path", c.Request.URL.Path).
			Logger()

		c.Request = c.Request.WithContext(reqLogger.WithContext(c.Request.Context()))

		start := time.Now()
		c.Next()

		reqLogger.Info().
			Int("status", c.Writer.Status()).
			Int64("duration_ms", time.Since(start).Milliseconds()).
			Msg("http request")
	}
}

func recoverMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if rec := recover(); rec != nil {
				zerolog.Ctx(c.Request.Context()).Error().
					Interface("panic", rec).
					Bytes("stack", debug.Stack()).
					Msg("http handler panic")
				c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
					"error": "Internal server error",
				})
			}
		}()
		c.Next()
	}
}

func normalizeHost(raw string) string {
	if raw == "" {
		return ""
	}
	first := strings.TrimSpace(strings.Split(raw, ",")[0])
	if first == "" {
		return ""
	}
	first = strings.TrimPrefix(first, "https://")
	first = strings.TrimPrefix(first, "http://")
	if idx := strings.IndexByte(first, '/'); idx >= 0 {
		first = first[:idx]
	}
	lower := strings.ToLower(first)
	lower = strings.TrimSuffix(lower, ":80")
	lower = strings.TrimSuffix(lower, ":443")
	return lower
}

func parseHeaderHost(raw string) string {
	if raw == "" {
		return ""
	}
	u, err := url.Parse(raw)
	if err != nil || u.Host == "" {
		return ""
	}
	return normalizeHost(u.Host)
}

func isMutatingMethod(method string) bool {
	switch strings.ToUpper(method) {
	case http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete:
		return true
	default:
		return false
	}
}

func securityMiddleware(cfg Config) gin.HandlerFunc {
	allowedHost := normalizeHost(cfg.AppHost)
	corsOrigin := strings.TrimSpace(cfg.CORSOrigin)
	corsHost := parseHeaderHost(corsOrigin)

	return func(c *gin.Context) {
		applySecurityHeaders(c)
		if applyCORS(c, corsOrigin) {
			return
		}
		if c.Request.URL.Path == "/api/v1/health" {
			c.Next()
			return
		}
		requestHost := resolveRequestHost(c)
		if allowedHost != "" && requestHost != allowedHost {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Host not allowed"})
			return
		}
		if isMutatingMethod(c.Request.Method) {
			if reason := validateMutatingOrigin(c, allowedHost, requestHost, corsHost); reason != "" {
				c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": reason})
				return
			}
		}
		c.Next()
	}
}

func applySecurityHeaders(c *gin.Context) {
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("X-Frame-Options", "DENY")
	c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
	c.Header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
}

func applyCORS(c *gin.Context, corsOrigin string) bool {
	if corsOrigin == "" {
		return false
	}
	c.Header("Access-Control-Allow-Origin", corsOrigin)
	c.Header("Vary", "Origin")
	c.Header("Access-Control-Allow-Credentials", "true")
	c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
	c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
	if c.Request.Method == http.MethodOptions {
		c.AbortWithStatus(http.StatusNoContent)
		return true
	}
	return false
}

func resolveRequestHost(c *gin.Context) string {
	if fwd := normalizeHost(c.GetHeader("X-Forwarded-Host")); fwd != "" {
		return fwd
	}
	return normalizeHost(c.Request.Host)
}

func etagMiddleware(baseTag string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if baseTag != "" && c.Request.Method == http.MethodGet {
			etag := `"` + strings.Trim(baseTag, `"`) + "-" + c.Request.URL.Path + `"`
			c.Header("ETag", etag)
			c.Header("Cache-Control", "public, max-age=60")
			if c.GetHeader("If-None-Match") == etag {
				c.AbortWithStatus(http.StatusNotModified)
				return
			}
		}
		c.Next()
	}
}

func validateMutatingOrigin(c *gin.Context, allowedHost, requestHost, corsHost string) string {
	expectedHost := allowedHost
	if expectedHost == "" {
		expectedHost = requestHost
	}
	isAllowed := func(h string) bool {
		return h != "" && (h == expectedHost || (corsHost != "" && h == corsHost))
	}

	if origin := c.GetHeader("Origin"); origin != "" {
		if !isAllowed(parseHeaderHost(origin)) {
			return "Invalid origin"
		}
		return ""
	}
	if referer := c.GetHeader("Referer"); referer != "" {
		if !isAllowed(parseHeaderHost(referer)) {
			return "Invalid referer"
		}
		return ""
	}
	if allowedHost != "" {
		return "Missing origin header"
	}
	return ""
}
