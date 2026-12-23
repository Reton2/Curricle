package main

import (
	"fmt"

	"github.com/spf13/cobra"
)

// newStatsCmd builds the "curricle stats" command for viewing program and course completion summaries.
func newStatsCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "stats",
		Short: "Show program and per-course completion statistics",
		Long:  "Displays overall completion percentage, total logged study time, active timers, and per-course breakdown.",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			summary, err := svcs.Stats.Get(c.Context())
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(summary)
			}

			fmt.Printf("%s (%s)\n", summary.ProgramTitle, summary.ProgramID)
			fmt.Printf("Overall: %d/%d lessons (%.1f%%) | %d/%d courses | %.1fh logged | %d active timers\n\n",
				summary.DoneLessons, summary.TotalLessons, summary.CompletionPct,
				summary.DoneCourses, summary.TotalCourses,
				float64(summary.TotalMinutes)/60.0, summary.ActiveTimers,
			)
			for _, cs := range summary.Courses {
				prereq := "ready"
				if !cs.PrereqsMet {
					prereq = fmt.Sprintf("needs %v", cs.MissingPrereqs)
				}
				fmt.Printf("%-12s %2d/%-2d (%5.1f%%)  %5.1fh/%4.1fh  [%s]\n",
					cs.CourseID, cs.DoneLessons, cs.TotalLessons, cs.CompletionPct,
					float64(cs.LoggedMinutes)/60.0, cs.EstimatedHours, prereq)
			}
			return nil
		},
	}
}
