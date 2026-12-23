package main

import (
	"fmt"
	"strconv"

	"github.com/spf13/cobra"

	"github.com/Reton2/Curricle/pkg/dtos"
)

// newCheckpointCmd builds the "curricle checkpoint" command group for recording checkpoint attempts.
func newCheckpointCmd(cli *cliContext) *cobra.Command {
	cmd := &cobra.Command{
		Use:   "checkpoint",
		Short: "Record, list, and delete lesson checkpoint logs",
	}
	cmd.AddCommand(
		newCheckpointListCmd(cli),
		newCheckpointLogCmd(cli),
		newCheckpointDeleteCmd(cli),
	)
	return cmd
}

func newCheckpointListCmd(cli *cliContext) *cobra.Command {
	var (
		filterCourse string
		filterLesson string
	)
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List checkpoint attempt logs",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			rows, err := svcs.Checkpoint.List(c.Context(), filterCourse, filterLesson)
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(rows)
			}
			printCheckpoints(rows)
			return nil
		},
	}
	cmd.Flags().StringVar(&filterCourse, "course", "", "Optional course ID filter")
	cmd.Flags().StringVar(&filterLesson, "lesson", "", "Optional lesson/objective ID filter")
	return cmd
}

func printCheckpoints(rows []dtos.CheckpointLog) {
	if len(rows) == 0 {
		fmt.Println("No checkpoint logs recorded yet.")
		return
	}
	for _, cp := range rows {
		state := "FAIL"
		if cp.Passed {
			state = "PASS"
		}
		fmt.Printf("#%-4d [%s] %-20s %s\n", cp.ID, state, cp.ObjectiveID, cp.LoggedAt.Format("2006-01-02"))
	}
}

func newCheckpointLogCmd(cli *cliContext) *cobra.Command {
	var (
		lessonID   string
		passed     bool
		reflection string
	)
	cmd := &cobra.Command{
		Use:   "log",
		Short: "Log a new checkpoint attempt",
		RunE: func(c *cobra.Command, _ []string) error {
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			var reflPtr *string
			if reflection != "" {
				reflPtr = &reflection
			}
			saved, err := svcs.Checkpoint.Create(c.Context(), dtos.CreateCheckpointRequest{
				ObjectiveID: lessonID,
				Passed:      passed,
				Reflection:  reflPtr,
			})
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(saved)
			}
			fmt.Printf("Logged checkpoint #%d for %s (passed=%v)\n", saved.ID, saved.ObjectiveID, saved.Passed)
			return nil
		},
	}
	cmd.Flags().StringVar(&lessonID, "lesson", "", "Lesson/Objective ID (required)")
	cmd.Flags().BoolVar(&passed, "passed", false, "Whether the checkpoint passed")
	cmd.Flags().StringVar(&reflection, "reflection", "", "Optional reflection notes")
	_ = cmd.MarkFlagRequired("lesson")
	return cmd
}

func newCheckpointDeleteCmd(cli *cliContext) *cobra.Command {
	return &cobra.Command{
		Use:   "delete <id>",
		Short: "Delete a checkpoint log by ID",
		Args:  cobra.ExactArgs(1),
		RunE: func(c *cobra.Command, args []string) error {
			id, err := strconv.ParseInt(args[0], 10, 64)
			if err != nil {
				return fmt.Errorf("invalid checkpoint id %q", args[0])
			}
			svcs, _, closeDB, err := cli.openServices()
			if err != nil {
				return err
			}
			defer func() { _ = closeDB() }()

			deleted, err := svcs.Checkpoint.Delete(c.Context(), id)
			if err != nil {
				return err
			}
			if cli.jsonOutput {
				return printJSON(deleted)
			}
			fmt.Printf("Deleted checkpoint #%d\n", deleted.ID)
			return nil
		},
	}
}
