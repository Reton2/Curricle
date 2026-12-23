package yamlfs

import (
	"archive/zip"
	"bytes"
	"context"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}

func buildSampleZip(t *testing.T, prefix string) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)

	sampleDir := filepath.Join("..", "..", "..", "examples", "sample-curriculum")
	files := []string{
		"program.yaml",
		"courses/demo-101.yaml",
		"courses/demo-201.yaml",
		"courses/demo-301.yaml",
	}
	for _, rel := range files {
		raw, err := os.ReadFile(filepath.Join(sampleDir, filepath.FromSlash(rel)))
		if err != nil {
			t.Fatal(err)
		}
		w, err := zw.Create(prefix + rel)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := w.Write(raw); err != nil {
			t.Fatal(err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestFetchArchiveZipAndLoad(t *testing.T) {
	zipBytes := buildSampleZip(t, "demo-bundle/")
	var sawTokenOnOrigin, sawTokenOnCDN bool

	client := &http.Client{
		Transport: roundTripFunc(func(r *http.Request) (*http.Response, error) {
			if r.URL.Host == "github.com" {
				sawTokenOnOrigin = r.Header.Get("Authorization") == "Bearer secret-tok"
				return &http.Response{
					StatusCode: http.StatusFound,
					Header:     http.Header{"Location": []string{"https://cdn.example.com/demo-v1.0.0.zip"}},
					Body:       io.NopCloser(strings.NewReader("")),
				}, nil
			}
			sawTokenOnCDN = r.Header.Get("Authorization") != ""
			return &http.Response{
				StatusCode:    http.StatusOK,
				ContentLength: int64(len(zipBytes)),
				Header:        http.Header{"Content-Type": []string{"application/zip"}},
				Body:          io.NopCloser(bytes.NewReader(zipBytes)),
			}, nil
		}),
	}

	remoteDir := t.TempDir()
	repo, err := OpenRemote(context.Background(), FetchOptions{
		URL:        "https://github.com/Reton2/self-study/releases/download/v1.0.0/demo-curriculum-v1.0.0.zip",
		Token:      "secret-tok",
		RemoteDir:  remoteDir,
		HTTPClient: client,
	})
	if err != nil {
		t.Fatalf("OpenRemote failed: %v", err)
	}
	if !sawTokenOnOrigin {
		t.Fatalf("expected Bearer token on original HTTPS origin")
	}
	if sawTokenOnCDN {
		t.Fatalf("expected Bearer token to be stripped on cross-host redirect")
	}
	if repo.Program().ID != "demo-foundations" {
		t.Fatalf("unexpected program ID %q", repo.Program().ID)
	}

	// Second call with Refresh=false should reuse cached copy without calling HTTPClient.
	cachedRepo, err := OpenRemote(context.Background(), FetchOptions{
		URL:       "https://github.com/Reton2/self-study/releases/download/v1.0.0/demo-curriculum-v1.0.0.zip",
		RemoteDir: remoteDir,
		HTTPClient: &http.Client{
			Transport: roundTripFunc(func(*http.Request) (*http.Response, error) {
				t.Fatal("expected cached curriculum reuse without HTTP fetch")
				return nil, nil
			}),
		},
	})
	if err != nil || cachedRepo.Program().ID != "demo-foundations" {
		t.Fatalf("cached OpenRemote failed: %v", err)
	}
}

func TestFetchSecurityGuards(t *testing.T) {
	if _, err := FetchArchive(context.Background(), FetchOptions{
		URL:   "http://example.com/pkg-v1.0.0.zip",
		Token: "secret",
	}); err == nil || !strings.Contains(err.Error(), "insecure HTTP") {
		t.Fatalf("expected insecure HTTP token rejection, got %v", err)
	}

	for _, bad := range []string{"../evil.yaml", "/etc/passwd", `a\b.yaml`} {
		if err := ValidateEntryPath(bad); err == nil {
			t.Fatalf("expected ValidateEntryPath(%q) to fail", bad)
		}
	}
}
