package rest

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"testing"

	"github.com/rs/zerolog"

	"github.com/Reton2/Curricle/pkg/database/gormdb"
	"github.com/Reton2/Curricle/pkg/database/yamlfs"
	"github.com/Reton2/Curricle/pkg/service"
	"github.com/Reton2/Curricle/pkg/service/checkpoint"
	"github.com/Reton2/Curricle/pkg/service/curriculum"
	"github.com/Reton2/Curricle/pkg/service/health"
	"github.com/Reton2/Curricle/pkg/service/progress"
	"github.com/Reton2/Curricle/pkg/service/session"
	"github.com/Reton2/Curricle/pkg/service/stats"
	"github.com/Reton2/Curricle/pkg/service/stopwatch"
)

func newTestServer(t *testing.T, cfg Config) *Server {
	t.Helper()
	curr, err := yamlfs.Open(filepath.Join("..", "examples", "sample-curriculum"))
	if err != nil {
		t.Fatalf("yamlfs.Open failed: %v", err)
	}
	db, err := gormdb.OpenSQLite(":memory:")
	if err != nil {
		t.Fatalf("gormdb.OpenSQLite failed: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })
	silent := zerolog.Nop()
	currSvc := curriculum.New(curr)
	progSvc := progress.New(curr, gormdb.NewProgressRepository(db))
	sessSvc := session.New(curr, gormdb.NewSessionRepository(db))
	swSvc := stopwatch.New(curr, gormdb.NewStopwatchRepository(db))

	svcs := service.Services{
		Health:     health.New(curr, gormdb.NewHealthRepository(db)),
		Curriculum: currSvc,
		Progress:   progSvc,
		Session:    sessSvc,
		Stopwatch:  swSvc,
		Checkpoint: checkpoint.New(curr, gormdb.NewCheckpointRepository(db)),
		Stats:      stats.New(currSvc, progSvc, sessSvc, swSvc),
	}
	return NewServer(svcs, cfg, silent)
}

func doJSON(t *testing.T, h http.Handler, method, target string, body any) *httptest.ResponseRecorder {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatal(err)
		}
	}
	req := httptest.NewRequest(method, target, &buf)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestCurriculumReadEndpoints(t *testing.T) {
	srv := newTestServer(t, DefaultConfig())

	for _, path := range []string{
		"/swagger/doc.json",
		"/api/v1/health",
		"/api/v1/auth/status",
		"/api/v1/program",
		"/api/v1/courses",
		"/api/v1/courses/proofs-and-linear-algebra",
		"/api/v1/resources",
		"/api/v1/stats",
	} {
		rec := doJSON(t, srv, http.MethodGet, path, nil)
		if rec.Code != http.StatusOK {
			t.Fatalf("GET %s = %d (%s), want 200", path, rec.Code, rec.Body.String())
		}
	}

	rec := doJSON(t, srv, http.MethodGet, "/api/v1/program", nil)
	etag := rec.Header().Get("ETag")
	if etag == "" {
		t.Fatalf("expected ETag header on /api/v1/program")
	}
	req304 := httptest.NewRequest(http.MethodGet, "/api/v1/program", nil)
	req304.Header.Set("If-None-Match", etag)
	rec304 := httptest.NewRecorder()
	srv.ServeHTTP(rec304, req304)
	if rec304.Code != http.StatusNotModified {
		t.Fatalf("expected 304 Not Modified for matching ETag, got %d", rec304.Code)
	}

	reqStale := httptest.NewRequest(http.MethodGet, "/api/v1/program", nil)
	reqStale.Header.Set("If-None-Match", `"stale-etag"`)
	recStale := httptest.NewRecorder()
	srv.ServeHTTP(recStale, reqStale)
	if recStale.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for stale ETag, got %d", recStale.Code)
	}
	if got := recStale.Header().Get("ETag"); got != etag {
		t.Fatalf("expected consistent content-hash ETag %s, got %s", etag, got)
	}

	recResources := doJSON(t, srv, http.MethodGet, "/api/v1/resources", nil)
	if recResources.Header().Get("ETag") == etag {
		t.Fatalf("expected different ETags for distinct response bodies")
	}

	rec = doJSON(t, srv, http.MethodGet, "/api/v1/courses/does-not-exist", nil)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("missing course status = %d, want 404", rec.Code)
	}
	if rec.Header().Get("ETag") != "" {
		t.Fatalf("expected no ETag header on 404 response, got %q", rec.Header().Get("ETag"))
	}
}

func TestTrackingEndpointsFlow(t *testing.T) {
	srv := newTestServer(t, DefaultConfig())

	// Upsert progress
	rec := doJSON(t, srv, http.MethodPut, "/api/v1/progress", map[string]any{
		"objectiveId": "demo-101-w01-l1",
		"status":      "done",
		"confidence":  5,
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("PUT progress = %d (%s), want 200", rec.Code, rec.Body.String())
	}

	// Create, patch, delete session
	rec = doJSON(t, srv, http.MethodPost, "/api/v1/sessions", map[string]any{
		"lessonId":    "demo-101-w01-l1",
		"minutes":     30,
		"sessionDate": "2026-12-23",
		"notes":       "First pass",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST sessions = %d (%s), want 201", rec.Code, rec.Body.String())
	}
	var created struct {
		Saved struct {
			ID int64 `json:"id"`
		} `json:"saved"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &created); err != nil {
		t.Fatal(err)
	}
	idStr := strconv.FormatInt(created.Saved.ID, 10)

	rec = doJSON(t, srv, http.MethodPatch, "/api/v1/sessions/"+idStr, map[string]any{
		"lessonId":    "demo-101-w01-l1",
		"minutes":     45,
		"sessionDate": "2026-12-23",
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("PATCH sessions = %d (%s), want 200", rec.Code, rec.Body.String())
	}

	rec = doJSON(t, srv, http.MethodDelete, "/api/v1/sessions/"+idStr, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("DELETE sessions = %d, want 200", rec.Code)
	}

	// Start & stop timer
	rec = doJSON(t, srv, http.MethodPost, "/api/v1/timers", map[string]any{
		"lessonId": "demo-101-w01-l2",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST timers = %d, want 201", rec.Code)
	}
	rec = doJSON(t, srv, http.MethodDelete, "/api/v1/timers/demo-101-w01-l2?sessionDate=2026-12-23", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("DELETE timers = %d (%s), want 200", rec.Code, rec.Body.String())
	}

	// Create & delete checkpoint
	rec = doJSON(t, srv, http.MethodPost, "/api/v1/checkpoints", map[string]any{
		"objectiveId": "demo-101-w01-l1",
		"passed":      true,
		"reflection":  "Solid proof",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST checkpoints = %d, want 201", rec.Code)
	}
	var cpResp struct {
		Saved struct {
			ID int64 `json:"id"`
		} `json:"saved"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &cpResp); err != nil {
		t.Fatal(err)
	}
	rec = doJSON(t, srv, http.MethodDelete, "/api/v1/checkpoints/"+strconv.FormatInt(cpResp.Saved.ID, 10), nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("DELETE checkpoints = %d, want 200", rec.Code)
	}
}

func TestSecurityHostAndOriginEnforcement(t *testing.T) {
	cfg := DefaultConfig()
	cfg.AppHost = "curricle.local"
	srv := newTestServer(t, cfg)

	// Health bypasses host check
	req := httptest.NewRequest(http.MethodGet, "/api/v1/health", nil)
	req.Host = "evil.local"
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("health should bypass host check, got %d", rec.Code)
	}

	// Wrong host blocked
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses", nil)
	req.Host = "evil.local"
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("wrong host should be 403, got %d", rec.Code)
	}

	// Mutating request without Origin when APP_HOST is set is blocked
	req = httptest.NewRequest(http.MethodPut, "/api/v1/progress", bytes.NewBufferString(`{}`))
	req.Host = "curricle.local"
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("missing origin should be 403, got %d", rec.Code)
	}
}

func TestSPAServingAndFallback(t *testing.T) {
	spaDir := t.TempDir()
	if err := os.WriteFile(filepath.Join(spaDir, "index.html"), []byte("<html>curricle-spa</html>"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(spaDir, "app.js"), []byte("console.log('ok')"), 0o644); err != nil {
		t.Fatal(err)
	}

	cfg := DefaultConfig()
	cfg.StaticDir = spaDir
	srv := newTestServer(t, cfg)

	// Static asset served directly
	rec := doJSON(t, srv, http.MethodGet, "/app.js", nil)
	if rec.Code != http.StatusOK || !bytes.Contains(rec.Body.Bytes(), []byte("console.log")) {
		t.Fatalf("expected /app.js asset, got %d (%s)", rec.Code, rec.Body.String())
	}

	// Client-side route falls back to index.html
	rec = doJSON(t, srv, http.MethodGet, "/courses/proofs-and-linear-algebra", nil)
	if rec.Code != http.StatusOK || !bytes.Contains(rec.Body.Bytes(), []byte("curricle-spa")) {
		t.Fatalf("expected SPA fallback index.html, got %d", rec.Code)
	}

	// Unknown /api/* route still returns 404 JSON
	rec = doJSON(t, srv, http.MethodGet, "/api/v1/unknown", nil)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown /api route, got %d", rec.Code)
	}
}
