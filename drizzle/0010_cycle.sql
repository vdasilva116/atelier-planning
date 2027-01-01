CREATE TABLE "cycle_day" (
	"owner_id" text NOT NULL,
	"date" date NOT NULL,
	"flow" text,
	"symptoms" text[] DEFAULT '{}' NOT NULL,
	"note" text,
	CONSTRAINT "cycle_day_owner_id_date_pk" PRIMARY KEY("owner_id","date")
);
--> statement-breakpoint
CREATE TABLE "period" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "sex" text;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "cycle_shared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "cycle_day" ADD CONSTRAINT "cycle_day_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "period" ADD CONSTRAINT "period_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "period_owner_start_idx" ON "period" USING btree ("owner_id","start_date");