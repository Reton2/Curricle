package main

import (
	"fmt"
	"time"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// newStopwatchCmd builds the "curricle stopwatch" command group for per-lesson timers.
func newStopwatchCmd(cli *cliContext) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "stopwatch",
		Short: "Start, stop, and list active lesson stopwatches",
	}
	cmd.AddCommand(
		newStopwatchListCmd(cli),
		newStopwatchStartCmd(cli),
		newStopwatchStopCmd(cli),
	)
	return cmd
}

func newStopwatchListCmd(cli *cliContext) *cobra.Command {
	var filterCourse string
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List currently running lesson stopwatches",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			rows, err := svcs.Stopwatch.List(c.Context(), filterCourse)
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(rows)
			}
			printTimers(rows)
			return nil
		},
	}
	cmd.Flags().StringVar(&filterCourse, "course", "", "Optional course ID filter")
	return cmd
}

func printTimers(rows []dtos.ActiveTimer) {
	if len(rows) == 0 {
		fmt.Println("No active stopwatches.")
		return
	}
	for _, t := range rows {
		elapsed := time.Since(t.StartedAt).Truncate(time.Second)
		fmt.Printf("%-20s %-12s started=%s (%s elapsed)\n", t.LessonID, t.CourseID, t.StartedAt.Format(time.RFC3339), elapsed)
	}
}

func newStopwatchStartCmd(cli *cliContext) *cobra.Command {
	var lessonID string
	cmd := &cobra.Command{
		Use:   "start",
		Short: "Start a stopwatch for a lesson",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			timer, err := svcs.Stopwatch.Start(c.Context(), dtos.StartTimerRequest{
				LessonID: lessonID,
			})
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(timer)
			}
			fmt.Printf("Started stopwatch for %s at %s\n", timer.LessonID, timer.StartedAt.Format(time.RFC3339))
			return nil
		},
	}
	cmd.Flags().StringVar(&lessonID, "lesson", "", "Lesson ID (required)")
	_ = cmd.MarkFlagRequired("lesson")
	return cmd
}

func newStopwatchStopCmd(cli *cliContext) *cobra.Command {
	var sessionDate string
	cmd := &cobra.Command{
		Use:   "stop <lesson-id>",
		Short: "Stop an active stopwatch and log its study session",
		Args:  cobra.ExactArgs(1),
		RunE: func(c *cobra.Command, args []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			res, err := svcs.Stopwatch.Stop(c.Context(), dtos.StopTimerRequest{
				LessonID:    args[0],
				SessionDate: sessionDate,
			})
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(res)
			}
			fmt.Printf("Stopped stopwatch for %s — logged session #%d (%dm)\n",
				res.Saved.LessonID, res.Saved.ID, res.ElapsedMinutes)
			return nil
		},
	}
	cmd.Flags().StringVar(&sessionDate, "date", "", "Optional session date YYYY-MM-DD")
	return cmd
}
