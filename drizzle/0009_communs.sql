CREATE TABLE "shared_menu" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shared_menu_member" (
	"menu_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "shared_menu_member_menu_id_user_id_pk" PRIMARY KEY("menu_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "pet_taste" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"pet_id" uuid,
	"name" text NOT NULL,
	"verdict" text NOT NULL,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collection_link" (
	"owner_id" text NOT NULL,
	"kind" text NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "collection_link_owner_id_kind_pk" PRIMARY KEY("owner_id","kind"),
	CONSTRAINT "collection_link_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "meal" DROP CONSTRAINT "meal_owner_id_date_slot_pk";--> statement-breakpoint
ALTER TABLE "meal" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "shopping_item" ALTER COLUMN "owner_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "meal" ADD COLUMN "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "meal" ADD COLUMN "menu_id" uuid;--> statement-breakpoint
ALTER TABLE "shopping_item" ADD COLUMN "menu_id" uuid;--> statement-breakpoint
ALTER TABLE "budget_recurring" ADD COLUMN "changes" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "shared_menu_member" ADD CONSTRAINT "shared_menu_member_menu_id_shared_menu_id_fk" FOREIGN KEY ("menu_id") REFERENCES "public"."shared_menu"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_menu_member" ADD CONSTRAINT "shared_menu_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_taste" ADD CONSTRAINT "pet_taste_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_taste" ADD CONSTRAINT "pet_taste_pet_id_pet_id_fk" FOREIGN KEY ("pet_id") REFERENCES "public"."pet"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_link" ADD CONSTRAINT "collection_link_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shared_menu_member_user_idx" ON "shared_menu_member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "pet_taste_owner_idx" ON "pet_taste" USING btree ("owner_id");--> statement-breakpoint
ALTER TABLE "meal" ADD CONSTRAINT "meal_menu_id_shared_menu_id_fk" FOREIGN KEY ("menu_id") REFERENCES "public"."shared_menu"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopping_item" ADD CONSTRAINT "shopping_item_menu_id_shared_menu_id_fk" FOREIGN KEY ("menu_id") REFERENCES "public"."shared_menu"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "meal_owner_slot_idx" ON "meal" USING btree ("owner_id","date","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "meal_menu_slot_idx" ON "meal" USING btree ("menu_id","date","slot");--> statement-breakpoint
CREATE INDEX "shopping_item_menu_idx" ON "shopping_item" USING btree ("menu_id");--> statement-breakpoint
ALTER TABLE "meal" ADD CONSTRAINT "meal_place" CHECK (num_nonnulls("meal"."owner_id", "meal"."menu_id") = 1);--> statement-breakpoint
ALTER TABLE "shopping_item" ADD CONSTRAINT "shopping_item_place" CHECK (num_nonnulls("shopping_item"."owner_id", "shopping_item"."menu_id") = 1);