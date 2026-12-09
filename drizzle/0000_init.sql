CREATE TABLE `experiences` (
	`id` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`owner_id` text,
	`name` text NOT NULL,
	`draft` text NOT NULL,
	`published` text,
	`published_at` integer,
	`version` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `experiences_code_unique` ON `experiences` (`code`);