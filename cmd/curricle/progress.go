package main

import (
	"fmt"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// newProgressCmd builds the "curricle progress" command group for viewing and updating lesson mastery.
func newProgressCmd(cli *cliContext) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "progress",
		Short: "View and update lesson mastery progress",
	}
	cmd.AddCommand(
		newProgressListCmd(cli),
		newProgressSetCmd(cli),
	)
	return cmd
}

func newProgressListCmd(cli *cliContext) *cobra.Command {
	var filterCourse string
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List recorded lesson progress",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			rows, err := svcs.Progress.List(c.Context(), filterCourse)
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(rows)
			}
			printProgress(rows)
			return nil
		},
	}
	cmd.Flags().StringVar(&filterCourse, "course", "", "Optional course ID filter")
	return cmd
}

func printProgress(rows []dtos.ObjectiveProgress) {
	if len(rows) == 0 {
		fmt.Println("No progress recorded yet.")
		return
	}
	for _, p := range rows {
		conf := "-"
		if p.Confidence != nil {
			conf = fmt.Sprintf("%d/5", *p.Confidence)
		}
		fmt.Printf("%-20s %-12s %-12s conf=%s\n", p.ObjectiveID, p.CourseID, p.Status, conf)
	}
}

func newProgressSetCmd(cli *cliContext) *cobra.Command {
	var (
		lessonID   string
		statusStr  string
		confidence int
	)
	cmd := &cobra.Command{
		Use:   "set",
		Short: "Upsert lesson mastery status and optional confidence (1-5)",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			var confPtr *int
			if c.Flags().Changed("confidence") {
				confPtr = &confidence
			}
			saved, err := svcs.Progress.Upsert(c.Context(), dtos.UpsertProgressRequest{
				ObjectiveID: lessonID,
				Status:      dtos.ObjectiveStatus(statusStr),
				Confidence:  confPtr,
			})
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(saved)
			}
			fmt.Printf("Saved progress: %s -> %s\n", saved.ObjectiveID, saved.Status)
			return nil
		},
	}
	cmd.Flags().StringVar(&lessonID, "lesson", "", "Lesson/Objective ID (required)")
	cmd.Flags().StringVar(&statusStr, "status", "done", "Status: todo | in_progress | done | review")
	cmd.Flags().IntVar(&confidence, "confidence", 0, "Optional confidence rating (1..5)")
	_ = cmd.MarkFlagRequired("lesson")
	return cmd
}
