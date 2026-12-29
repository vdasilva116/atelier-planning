CREATE TYPE "public"."screen_kind" AS ENUM('movie', 'tv');--> statement-breakpoint
CREATE TYPE "public"."screen_status" AS ENUM('watching', 'to_watch', 'watched');--> statement-breakpoint
CREATE TABLE "screen_title" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"kind" "screen_kind" NOT NULL,
	"tmdb_id" integer,
	"title" text NOT NULL,
	"year" integer,
	"maker" text,
	"overview" text,
	"minutes" integer,
	"seasons" integer,
	"poster_path" text,
	"status" "screen_status" NOT NULL,
	"season" integer,
	"episode" integer,
	"rating" integer,
	"liked" boolean DEFAULT false NOT NULL,
	"watched_on" date,
	"review" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "screen_title" ADD CONSTRAINT "screen_title_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "screen_title_owner_idx" ON "screen_title" USING btree ("owner_id");