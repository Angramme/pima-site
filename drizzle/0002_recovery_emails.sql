ALTER TABLE "users" ADD COLUMN "sorbonne_email" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "recovery_email" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_sorbonne_email_unique" UNIQUE("sorbonne_email");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_recovery_email_unique" UNIQUE("recovery_email");--> statement-breakpoint
-- accounts created twice for the same person: the older copy goes (votes and sessions with it)
DELETE FROM "users" AS "u" WHERE trim(coalesce("u"."email", '')) <> '' AND EXISTS (
	SELECT 1 FROM "users" AS "v"
	WHERE lower(trim("v"."email")) = lower(trim("u"."email")) AND "v"."created_at" > "u"."created_at"
);--> statement-breakpoint
-- the one email column splits by domain
UPDATE "users" SET "sorbonne_email" = lower(trim("email"))
	WHERE lower(trim("email")) ~ '@(etu\.)?sorbonne-universite\.fr$';--> statement-breakpoint
UPDATE "users" SET "recovery_email" = lower(trim("email"))
	WHERE trim(coalesce("email", '')) <> '' AND lower(trim("email")) !~ '@(etu\.)?sorbonne-universite\.fr$';
