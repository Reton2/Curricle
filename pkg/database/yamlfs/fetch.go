package yamlfs

import (
	"archive/tar"
	"archive/zip"
	"compress/gzip"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"github.com/Reton2/Curricle/pkg/domain"
)

const (
	defaultMaxArchiveBytes = 50 << 20 // 50 MiB
	maxRedirects           = 10
)

var safePkgRe = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9._-]*$`)
var versionSuffixRe = regexp.MustCompile(`-v?[0-9]+\.[0-9]+\.[0-9]+.*$`)

// FetchOptions configures remote curriculum archive downloading and extraction.
type FetchOptions struct {
	URL        string
	Token      string
	RemoteDir  string
	Refresh    bool
	MaxBytes   int64
	HTTPClient *http.Client
}

// OpenRemote ensures the remote curriculum archive is present in opts.RemoteDir
// (reusing an existing extracted copy unless opts.Refresh is true), then loads
// and validates it via Open in loader.go.
func OpenRemote(ctx context.Context, opts FetchOptions) (domain.CurriculumRepository, error) {
	_, pkgName, err := DerivePackageName(opts.URL)
	if err != nil {
		return nil, err
	}
	remoteDir := opts.RemoteDir
	if strings.TrimSpace(remoteDir) == "" {
		remoteDir = "./data/remote-curriculum"
	}
	cachedDir := filepath.Join(remoteDir, pkgName)
	if !opts.Refresh && fileExists(filepath.Join(ResolveActiveDir(cachedDir), "program.yaml")) {
		return Open(cachedDir)
	}

	installedDir, err := FetchArchive(ctx, opts)
	if err != nil {
		return nil, err
	}
	return Open(installedDir)
}

// DerivePackageName extracts a sanitized package directory name from an archive URL.
func DerivePackageName(rawURL string) (string, string, error) {
	u, err := url.Parse(rawURL)
	if err != nil {
		return "", "", fmt.Errorf("invalid curriculum URL: %w", err)
	}
	file := path.Base(u.Path)
	pkg := stripArchiveExt(file)
	pkg = versionSuffixRe.ReplaceAllString(pkg, "")
	if file == "" || file == "." || file == "/" || !safePkgRe.MatchString(pkg) {
		return "", "", fmt.Errorf("invalid curriculum package name derived from URL: %s", rawURL)
	}
	return file, pkg, nil
}

func stripArchiveExt(file string) string {
	for _, ext := range []string{".tar.gz", ".tgz", ".zip"} {
		if strings.HasSuffix(file, ext) {
			return strings.TrimSuffix(file, ext)
		}
	}
	return file
}

// ValidateEntryPath rejects absolute paths, backslashes, or ".." traversal segments.
func ValidateEntryPath(entry string) error {
	if entry == "" {
		return nil
	}
	if strings.HasPrefix(entry, "/") || strings.Contains(entry, `\`) {
		return fmt.Errorf("rejected unsafe archive entry path: %s", entry)
	}
	for _, seg := range strings.Split(entry, "/") {
		if seg == ".." {
			return fmt.Errorf("rejected unsafe archive entry path: %s", entry)
		}
	}
	return nil
}

// FetchArchive downloads and safely extracts a .zip, .tar.gz, or .tgz curriculum
// archive into opts.RemoteDir/<package-name>, returning the extracted directory.
func FetchArchive(ctx context.Context, opts FetchOptions) (string, error) {
	initialURL, err := validateFetchURL(opts.URL, opts.Token)
	if err != nil {
		return "", err
	}
	fileName, pkgName, err := DerivePackageName(opts.URL)
	if err != nil {
		return "", err
	}

	maxBytes := opts.MaxBytes
	if maxBytes <= 0 {
		maxBytes = defaultMaxArchiveBytes
	}

	tmpDir, err := os.MkdirTemp("", "curricle-fetch-*")
	if err != nil {
		return "", fmt.Errorf("create temp dir: %w", err)
	}
	defer func() { _ = os.RemoveAll(tmpDir) }()

	archivePath := filepath.Join(tmpDir, fileName)
	if err := downloadWithSafeRedirects(ctx, initialURL, opts.Token, archivePath, maxBytes, opts.HTTPClient); err != nil {
		return "", err
	}

	extractDir := filepath.Join(tmpDir, "extracted")
	if err := extractArchive(archivePath, extractDir, maxBytes); err != nil {
		return "", err
	}

	return installExtractedDir(extractDir, opts.RemoteDir, pkgName)
}

func validateFetchURL(rawURL, token string) (*url.URL, error) {
	u, err := url.Parse(rawURL)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.Host == "" {
		return nil, fmt.Errorf("unsupported CURRICULUM_URL protocol (must be http:// or https://)")
	}
	if token != "" && u.Scheme != "https" {
		return nil, errors.New("refusing to send CURRICULUM_TOKEN over insecure HTTP URL")
	}
	if token != "" && strings.ContainsAny(token, "\r\n") {
		return nil, errors.New("invalid CURRICULUM_TOKEN: must not contain newlines")
	}
	return u, nil
}

func downloadWithSafeRedirects(
	ctx context.Context,
	initialURL *url.URL,
	token, destPath string,
	maxBytes int64,
	client *http.Client,
) error {
	if client == nil {
		client = &http.Client{Timeout: 60 * time.Second}
	}
	noRedirectClient := *client
	noRedirectClient.CheckRedirect = func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}

	resp, err := followSafeRedirects(ctx, &noRedirectClient, initialURL, token)
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("failed to fetch curriculum archive: HTTP %d", resp.StatusCode)
	}
	if resp.ContentLength > maxBytes {
		return fmt.Errorf("archive exceeds maximum allowed size (%d bytes)", maxBytes)
	}
	return writeLimitedFile(destPath, resp.Body, maxBytes)
}

func followSafeRedirects(ctx context.Context, client *http.Client, initialURL *url.URL, token string) (*http.Response, error) {
	current := initialURL
	for hop := 0; hop <= maxRedirects; hop++ {
		req, err := http.NewRequestWithContext(ctx, http.MethodGet, current.String(), nil)
		if err != nil {
			return nil, err
		}
		if token != "" && current.Scheme == "https" && current.Host == initialURL.Host {
			req.Header.Set("Authorization", "Bearer "+token)
		}

		resp, err := client.Do(req)
		if err != nil {
			return nil, err
		}
		if !isRedirectStatus(resp.StatusCode) {
			return resp, nil
		}

		nextURL, err := resolveNextRedirect(current, resp.Header.Get("Location"))
		_ = resp.Body.Close()
		if err != nil {
			return nil, err
		}
		current = nextURL
	}
	return nil, fmt.Errorf("too many redirects (max %d)", maxRedirects)
}

func isRedirectStatus(code int) bool {
	return code == http.StatusMovedPermanently ||
		code == http.StatusFound ||
		code == http.StatusSeeOther ||
		code == http.StatusTemporaryRedirect ||
		code == http.StatusPermanentRedirect
}

func resolveNextRedirect(current *url.URL, location string) (*url.URL, error) {
	if location == "" {
		return nil, errors.New("redirect response missing Location header")
	}
	next, err := current.Parse(location)
	if err != nil {
		return nil, fmt.Errorf("invalid redirect Location %q: %w", location, err)
	}
	if next.Scheme != "https" && next.Scheme != "http" {
		return nil, fmt.Errorf("blocked redirect to unsupported protocol: %s", next.Scheme)
	}
	if current.Scheme == "https" && next.Scheme != "https" {
		return nil, errors.New("blocked insecure redirect downgrade from HTTPS to HTTP")
	}
	return next, nil
}

func writeLimitedFile(destPath string, r io.Reader, maxBytes int64) error {
	f, err := os.Create(destPath)
	if err != nil {
		return err
	}
	written, copyErr := io.Copy(f, io.LimitReader(r, maxBytes+1))
	closeErr := f.Close()
	if copyErr != nil {
		return copyErr
	}
	if closeErr != nil {
		return closeErr
	}
	if written > maxBytes {
		return fmt.Errorf("archive exceeds maximum allowed size (%d bytes)", maxBytes)
	}
	return nil
}

func extractArchive(archivePath, destDir string, maxBytes int64) error {
	if err := os.MkdirAll(destDir, 0o755); err != nil {
		return err
	}
	switch {
	case strings.HasSuffix(archivePath, ".zip"):
		return extractZip(archivePath, destDir, maxBytes)
	case strings.HasSuffix(archivePath, ".tar.gz"), strings.HasSuffix(archivePath, ".tgz"):
		return extractTarGz(archivePath, destDir, maxBytes)
	default:
		return fmt.Errorf("unsupported archive format: %s", filepath.Base(archivePath))
	}
}

func extractZip(archivePath, destDir string, maxBytes int64) error {
	zr, err := zip.OpenReader(archivePath)
	if err != nil {
		return fmt.Errorf("open zip: %w", err)
	}
	defer func() { _ = zr.Close() }()

	var total int64
	for _, f := range zr.File {
		n, err := extractZipEntry(f, destDir, maxBytes-total)
		if err != nil {
			return err
		}
		total += n
	}
	return nil
}

func extractZipEntry(f *zip.File, destDir string, remaining int64) (int64, error) {
	if err := ValidateEntryPath(f.Name); err != nil {
		return 0, err
	}
	if f.Mode()&os.ModeSymlink != 0 {
		return 0, fmt.Errorf("rejected symlink in zip archive: %s", f.Name)
	}
	target := filepath.Join(destDir, filepath.FromSlash(f.Name))
	if f.FileInfo().IsDir() {
		return 0, os.MkdirAll(target, 0o755)
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return 0, err
	}
	rc, err := f.Open()
	if err != nil {
		return 0, err
	}
	defer func() { _ = rc.Close() }()
	return copyEntryFile(target, rc, remaining)
}

func extractTarGz(archivePath, destDir string, maxBytes int64) error {
	f, err := os.Open(archivePath)
	if err != nil {
		return err
	}
	defer func() { _ = f.Close() }()

	gzr, err := gzip.NewReader(f)
	if err != nil {
		return fmt.Errorf("open gzip: %w", err)
	}
	defer func() { _ = gzr.Close() }()

	tr := tar.NewReader(gzr)
	var total int64
	for {
		hdr, err := tr.Next()
		if errors.Is(err, io.EOF) {
			return nil
		}
		if err != nil {
			return fmt.Errorf("read tar: %w", err)
		}
		n, err := extractTarEntry(hdr, tr, destDir, maxBytes-total)
		if err != nil {
			return err
		}
		total += n
	}
}

func extractTarEntry(hdr *tar.Header, r io.Reader, destDir string, remaining int64) (int64, error) {
	if err := ValidateEntryPath(hdr.Name); err != nil {
		return 0, err
	}
	target := filepath.Join(destDir, filepath.FromSlash(hdr.Name))
	switch hdr.Typeflag {
	case tar.TypeDir:
		return 0, os.MkdirAll(target, 0o755)
	case tar.TypeReg:
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return 0, err
		}
		return copyEntryFile(target, r, remaining)
	case tar.TypeSymlink, tar.TypeLink:
		return 0, fmt.Errorf("rejected link in tar archive: %s", hdr.Name)
	default:
		return 0, nil
	}
}

func copyEntryFile(target string, r io.Reader, remaining int64) (int64, error) {
	if remaining < 0 {
		return 0, errors.New("extracted archive exceeds maximum allowed size")
	}
	out, err := os.Create(target)
	if err != nil {
		return 0, err
	}
	n, copyErr := io.Copy(out, io.LimitReader(r, remaining+1))
	closeErr := out.Close()
	if copyErr != nil {
		return 0, copyErr
	}
	if closeErr != nil {
		return 0, closeErr
	}
	if n > remaining {
		return 0, errors.New("extracted archive exceeds maximum allowed size")
	}
	return n, nil
}

func installExtractedDir(extractDir, remoteDir, pkgName string) (string, error) {
	if strings.TrimSpace(remoteDir) == "" {
		remoteDir = "./data/remote-curriculum"
	}
	if err := os.MkdirAll(remoteDir, 0o755); err != nil {
		return "", err
	}
	sourceDir := ResolveActiveDir(extractDir)
	finalDir := filepath.Join(remoteDir, pkgName)
	if err := os.RemoveAll(finalDir); err != nil {
		return "", err
	}
	if err := os.Rename(sourceDir, finalDir); err != nil {
		return "", fmt.Errorf("install extracted curriculum to %s: %w", finalDir, err)
	}
	return finalDir, nil
}
