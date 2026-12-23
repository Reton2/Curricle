package main

import (
	"fmt"
	"strconv"
	"time"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// newSessionCmd builds the "curricle session" command group for logging and managing study sessions.
func newSessionCmd(cli *cliContext) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "session",
		Short: "Log, list, and delete study sessions",
	}
	cmd.AddCommand(
		newSessionListCmd(cli),
		newSessionLogCmd(cli),
		newSessionDeleteCmd(cli),
	)
	return cmd
}

func newSessionListCmd(cli *cliContext) *cobra.Command {
	var filterCourse string
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List recorded study sessions",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			rows, err := svcs.Session.List(c.Context(), filterCourse)
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(rows)
			}
			printSessions(rows)
			return nil
		},
	}
	cmd.Flags().StringVar(&filterCourse, "course", "", "Optional course ID filter")
	return cmd
}

func printSessions(rows []dtos.StudySession) {
	if len(rows) == 0 {
		fmt.Println("No study sessions logged yet.")
		return
	}
	for _, s := range rows {
		fmt.Printf("#%-4d %s  %3dm  %-12s %-20s\n", s.ID, s.SessionDate, s.Minutes, s.CourseID, s.LessonID)
	}
}

func newSessionLogCmd(cli *cliContext) *cobra.Command {
	var (
		lessonID    string
		minutes     int
		sessionDate string
		notes       string
	)
	cmd := &cobra.Command{
		Use:   "log",
		Short: "Log a new study session",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			if sessionDate == "" {
				sessionDate = time.Now().Format("2006-01-02")
			}
			var notesPtr *string
			if notes != "" {
				notesPtr = &notes
			}
			saved, err := svcs.Session.Create(c.Context(), dtos.SessionRequest{
				LessonID:    lessonID,
				Minutes:     minutes,
				SessionDate: sessionDate,
				Notes:       notesPtr,
			})
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(saved)
			}
			fmt.Printf("Logged session #%d: %dm on %s (%s)\n", saved.ID, saved.Minutes, saved.SessionDate, saved.LessonID)
			return nil
		},
	}
	cmd.Flags().StringVar(&lessonID, "lesson", "", "Lesson ID (required)")
	cmd.Flags().IntVar(&minutes, "minutes", 30, "Minutes studied (1..720)")
	cmd.Flags().StringVar(&sessionDate, "date", "", "Session date YYYY-MM-DD (defaults to today)")
	cmd.Flags().StringVar(&notes, "notes", "", "Optional study notes")
	_ = cmd.MarkFlagRequired("lesson")
	return cmd
}

func newSessionDeleteCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "delete <id>",
		Short: "Delete a study session by ID",
		Args:  cobra.ExactArgs(1),
		RunE: func(c *cobra.Command, args []string) error {
			id, err := strconv.ParseInt(args[0], 10, 64)
			if err != nil {
				return fmt.Errorf("invalid session id %q", args[0])
			}
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			deleted, err := svcs.Session.Delete(c.Context(), id)
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(deleted)
			}
			fmt.Printf("Deleted session #%d\n", deleted.ID)
			return nil
		},
	}
}
