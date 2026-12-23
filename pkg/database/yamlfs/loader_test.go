package yamlfs

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestOpenSampleCurriculum(t *testing.T) {
	dir := filepath.Join("..", "..", "..", "examples", "sample-curriculum")
	repo, err := Open(dir)
	if err != nil {
		t.Fatalf("Open(%s) failed: %v", dir, err)
	}

	if repo.Program().ID != "demo-foundations" {
		t.Fatalf("expected program id demo-foundations, got %q", repo.Program().ID)
	}
	courses := repo.Courses()
	if len(courses) != 3 {
		t.Fatalf("expected 3 courses, got %d", len(courses))
	}

	wantOrder := []string{"demo-101", "demo-201", "demo-301"}
	for i, want := range wantOrder {
		if courses[i].ID != want {
			t.Fatalf("course[%d] = %q, want %q", i, courses[i].ID, want)
		}
	}

	if cid, ok := repo.LessonCourseID("demo-101-w01-l1"); !ok || cid != "demo-101" {
		t.Fatalf("LessonCourseID = (%q, %v), want (demo-101, true)", cid, ok)
	}
}

func TestLessonHoursValidationAndLegacyObjectives(t *testing.T) {
	tmp := t.TempDir()
	coursesDir := filepath.Join(tmp, "courses")
	if err := os.MkdirAll(coursesDir, 0o755); err != nil {
		t.Fatal(err)
	}

	programSrc, err := os.ReadFile(filepath.Join("..", "..", "..", "examples", "sample-curriculum", "program.yaml"))
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(tmp, "program.yaml"), programSrc, 0o644); err != nil {
		t.Fatal(err)
	}

	validCourse := `
id: lesson-101
slug: lesson-101
title: Lesson Split Course
track: core
tier: 1
plan: essential
level: intro
duration_weeks: 1
weekly_hours: 8
total_hours: 8
prerequisites: []
prerequisite_skills: []
motivation: Test lesson array support.
aims: ["Build foundations"]
learning_outcomes: ["Prove statements"]
weeks:
  - week: 1
    theme: Proofs
    estimated_hours: 8
    objectives:
      - id: lesson-101-w01-l1
        title: Direct Proofs
        estimated_hours: 2.5
        checkpoint: Prove it.
      - id: lesson-101-w01-l2
        title: Induction
        estimated_hours: 2.5
        checkpoint: Induct it.
      - id: lesson-101-w01-l3
        title: Subspaces
        estimated_hours: 3
        checkpoint: Verify it.
capstone:
  title: Done
  deliverable: Ship it.
`
	coursePath := filepath.Join(coursesDir, "lesson-101.yaml")
	if err := os.WriteFile(coursePath, []byte(validCourse), 0o644); err != nil {
		t.Fatal(err)
	}

	repo, err := Open(tmp)
	if err != nil {
		t.Fatalf("expected valid legacy objectives course, got: %v", err)
	}
	if got := len(repo.Courses()[0].Weeks[0].Lessons); got != 3 {
		t.Fatalf("expected 3 normalized lessons, got %d", got)
	}

	badCourse := strings.Replace(validCourse, "estimated_hours: 3", "estimated_hours: 4", 1)
	if err := os.WriteFile(coursePath, []byte(badCourse), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := Open(tmp); err == nil || !strings.Contains(err.Error(), "lesson hours mismatch") {
		t.Fatalf("expected lesson hours mismatch error, got: %v", err)
	}
}

func TestRejectsUnsafeResourceURLs(t *testing.T) {
	programSrc, err := os.ReadFile(filepath.Join("..", "..", "..", "examples", "sample-curriculum", "program.yaml"))
	if err != nil {
		t.Fatal(err)
	}

	for _, badURL := range []string{"javascript:alert(1)", "data:text/html,<script>alert(1)</script>"} {
		tmp := t.TempDir()
		if err := os.MkdirAll(filepath.Join(tmp, "courses"), 0o755); err != nil {
			t.Fatal(err)
		}
		replaced := strings.Replace(
			string(programSrc),
			"https://richardhammack.github.io/BookOfProof/",
			badURL,
			1,
		)
		if err := os.WriteFile(filepath.Join(tmp, "program.yaml"), []byte(replaced), 0o644); err != nil {
			t.Fatal(err)
		}
		if _, err := Open(tmp); err == nil {
			t.Fatalf("expected error for unsafe URL %q, got nil", badURL)
		}
	}
}

func TestDetectsPrerequisiteCycle(t *testing.T) {
	tmp := t.TempDir()
	coursesDir := filepath.Join(tmp, "courses")
	if err := os.MkdirAll(coursesDir, 0o755); err != nil {
		t.Fatal(err)
	}

	programSrc, err := os.ReadFile(filepath.Join("..", "..", "..", "examples", "sample-curriculum", "program.yaml"))
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(tmp, "program.yaml"), programSrc, 0o644); err != nil {
		t.Fatal(err)
	}

	makeCourse := func(id, prereq, lessonID string) string {
		return `
id: ` + id + `
slug: ` + id + `
title: Course ` + id + `
track: core
tier: 1
plan: essential
level: intro
duration_weeks: 1
weekly_hours: 4
total_hours: 4
prerequisites: [` + prereq + `]
motivation: Cycle test
aims: ["Aim"]
learning_outcomes: ["Outcome"]
weeks:
  - week: 1
    theme: W1
    estimated_hours: 4
    lessons:
      - id: ` + lessonID + `
        title: L1
        checkpoint: Check
capstone:
  title: Cap
  deliverable: Deliv
`
	}

	if err := os.WriteFile(filepath.Join(coursesDir, "c1.yaml"), []byte(makeCourse("c1", "c2", "c1-l1")), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(coursesDir, "c2.yaml"), []byte(makeCourse("c2", "c1", "c2-l1")), 0o644); err != nil {
		t.Fatal(err)
	}

	if _, err := Open(tmp); err == nil || !strings.Contains(err.Error(), "cycle") {
		t.Fatalf("expected cycle detection error, got: %v", err)
	}
}
