CREATE TYPE "public"."book_status" AS ENUM('reading', 'to_read', 'wish', 'read');--> statement-breakpoint
CREATE TABLE "water_day" (
	"owner_id" text NOT NULL,
	"date" date NOT NULL,
	"ml" integer NOT NULL,
	CONSTRAINT "water_day_owner_id_date_pk" PRIMARY KEY("owner_id","date")
);
--> statement-breakpoint
CREATE TABLE "water_goal" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"ml" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "book" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"title" text NOT NULL,
	"author" text,
	"cover_id" integer,
	"status" "book_status" NOT NULL,
	"rating" integer,
	"finished_on" date,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gift_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"list_id" uuid NOT NULL,
	"title" text NOT NULL,
	"price_cents" integer,
	"url" text,
	"note" text,
	"reserved_by" text,
	"reserved_key_hash" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gift_list" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"title" text NOT NULL,
	"date" date,
	"token" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "gift_list_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "year_goal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"year" integer NOT NULL,
	"title" text NOT NULL,
	"target" integer,
	"unit" text,
	"current" integer DEFAULT 0 NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"is_private" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "sign" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "water_day" ADD CONSTRAINT "water_day_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "water_goal" ADD CONSTRAINT "water_goal_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "book" ADD CONSTRAINT "book_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gift_item" ADD CONSTRAINT "gift_item_list_id_gift_list_id_fk" FOREIGN KEY ("list_id") REFERENCES "public"."gift_list"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gift_list" ADD CONSTRAINT "gift_list_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "year_goal" ADD CONSTRAINT "year_goal_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "book_owner_idx" ON "book" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "gift_item_list_idx" ON "gift_item" USING btree ("list_id");--> statement-breakpoint
CREATE INDEX "gift_list_owner_idx" ON "gift_list" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "year_goal_owner_year_idx" ON "year_goal" USING btree ("owner_id","year");