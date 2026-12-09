ALTER TABLE "users" ALTER COLUMN "choisi" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "description" SET DEFAULT '';--> statement-breakpoint
-- the old site's placeholders, shown as "—" from now on
UPDATE "users" SET "choisi" = '' WHERE "choisi" = '? 😴';--> statement-breakpoint
UPDATE "users" SET "description" = '' WHERE "description" = 'TODO 😴';
