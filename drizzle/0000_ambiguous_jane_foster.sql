CREATE TABLE `active_timers` (
	`program_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`course_id` text NOT NULL,
	`started_at` integer NOT NULL,
	PRIMARY KEY(`program_id`, `lesson_id`)
);
--> statement-breakpoint
CREATE INDEX `idx_timers_program_course` ON `active_timers` (`program_id`,`course_id`);--> statement-breakpoint
CREATE TABLE `checkpoint_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`program_id` text NOT NULL,
	`objective_id` text NOT NULL,
	`passed` integer DEFAULT false NOT NULL,
	`reflection` text,
	`logged_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_checkpoints_program_objective` ON `checkpoint_logs` (`program_id`,`objective_id`);--> statement-breakpoint
CREATE TABLE `objective_progress` (
	`program_id` text NOT NULL,
	`objective_id` text NOT NULL,
	`course_id` text NOT NULL,
	`status` text DEFAULT 'todo' NOT NULL,
	`confidence` integer,
	`completed_at` integer,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`program_id`, `objective_id`)
);
--> statement-breakpoint
CREATE INDEX `idx_progress_program_course` ON `objective_progress` (`program_id`,`course_id`);--> statement-breakpoint
CREATE TABLE `study_sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`program_id` text NOT NULL,
	`course_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`minutes` integer NOT NULL,
	`session_date` text NOT NULL,
	`notes` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_sessions_program_date` ON `study_sessions` (`program_id`,`session_date`);--> statement-breakpoint
CREATE INDEX `idx_sessions_program_course` ON `study_sessions` (`program_id`,`course_id`);