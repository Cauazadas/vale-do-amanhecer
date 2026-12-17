ALTER TABLE online_presence ADD COLUMN companion_kind TEXT NOT NULL DEFAULT 'caua';
--> statement-breakpoint
ALTER TABLE online_presence ADD COLUMN pet_x INTEGER NOT NULL DEFAULT -1;
--> statement-breakpoint
ALTER TABLE online_presence ADD COLUMN pet_y INTEGER NOT NULL DEFAULT -1;
--> statement-breakpoint
ALTER TABLE online_presence ADD COLUMN pet_dir TEXT NOT NULL DEFAULT 'down';
--> statement-breakpoint
ALTER TABLE online_presence ADD COLUMN pet_moving INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE online_presence ADD COLUMN pet_attacking INTEGER NOT NULL DEFAULT 0;
