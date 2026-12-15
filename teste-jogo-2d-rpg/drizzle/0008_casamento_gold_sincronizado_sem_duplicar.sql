ALTER TABLE marriages ADD COLUMN last_sync_a TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE marriages ADD COLUMN last_sync_b TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE marriages ADD COLUMN last_sync_base_a INTEGER NOT NULL DEFAULT -1;
--> statement-breakpoint
ALTER TABLE marriages ADD COLUMN last_sync_base_b INTEGER NOT NULL DEFAULT -1;
