CREATE TYPE "public"."book_status" AS ENUM('outline', 'drafting', 'revising', 'finished', 'published');--> statement-breakpoint
CREATE TYPE "public"."poem_genre" AS ENUM('romance', 'terror', 'wit', 'gothic', 'sorrow', 'dramatic', 'humorous', 'emotional');--> statement-breakpoint
CREATE TYPE "public"."section_kind" AS ENUM('prologue', 'chapter', 'interlude', 'epilogue');--> statement-breakpoint
CREATE TYPE "public"."section_status" AS ENUM('outline', 'draft', 'finished', 'published');--> statement-breakpoint
CREATE TYPE "public"."visibility" AS ENUM('private', 'unlisted', 'public');--> statement-breakpoint
CREATE TABLE "books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text NOT NULL,
	"subtitle" text,
	"slug" text NOT NULL,
	"logline" text,
	"blurb" text,
	"genre" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"cover_style" jsonb,
	"status" "book_status" DEFAULT 'outline' NOT NULL,
	"visibility" "visibility" DEFAULT 'private' NOT NULL,
	"shelf_position" integer DEFAULT 0 NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	"price_cents" integer,
	"currency" text,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ideas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"body" jsonb,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"ribbon" text,
	"is_favourite" boolean DEFAULT false NOT NULL,
	"book_id" uuid,
	"poem_id" uuid,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "poems" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"slug" text NOT NULL,
	"genre" "poem_genre" DEFAULT 'emotional' NOT NULL,
	"content" jsonb,
	"content_text" text DEFAULT '' NOT NULL,
	"aesthetic" jsonb,
	"status" "section_status" DEFAULT 'draft' NOT NULL,
	"visibility" "visibility" DEFAULT 'private' NOT NULL,
	"is_favourite" boolean DEFAULT false NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"book_id" uuid NOT NULL,
	"kind" "section_kind" DEFAULT 'chapter' NOT NULL,
	"number" integer,
	"position" integer DEFAULT 0 NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"synopsis" text DEFAULT '' NOT NULL,
	"content" jsonb,
	"content_text" text DEFAULT '' NOT NULL,
	"word_count" integer DEFAULT 0 NOT NULL,
	"status" "section_status" DEFAULT 'draft' NOT NULL,
	"is_free_preview" boolean DEFAULT true NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"finished_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "ideas" ADD CONSTRAINT "ideas_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ideas" ADD CONSTRAINT "ideas_poem_id_poems_id_fk" FOREIGN KEY ("poem_id") REFERENCES "public"."poems"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sections" ADD CONSTRAINT "sections_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "books_slug_unique" ON "books" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "books_author_idx" ON "books" USING btree ("author_id","shelf_position");--> statement-breakpoint
CREATE INDEX "ideas_author_idx" ON "ideas" USING btree ("author_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "poems_slug_unique" ON "poems" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "poems_author_genre_idx" ON "poems" USING btree ("author_id","genre");--> statement-breakpoint
CREATE INDEX "sections_book_idx" ON "sections" USING btree ("book_id","position");