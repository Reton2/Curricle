package middleware

import (
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
)

// SecurityOptions configures host validation and CORS headers for the API server.
type SecurityOptions struct {
	AppHost    string
	CORSOrigin string
}

// Security applies security response headers, CORS handling, host allowlist enforcement,
// and Origin/Referer CSRF checks for mutating requests.
func Security(opts SecurityOptions) gin.HandlerFunc {
	allowedHost := normalizeHost(opts.AppHost)
	corsOrigin := strings.TrimSpace(opts.CORSOrigin)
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
