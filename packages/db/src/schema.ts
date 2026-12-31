import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import {
  BOOK_STATUSES,
  NOTE_KINDS,
  POEM_GENRES,
  SECTION_KINDS,
  SECTION_STATUSES,
  VISIBILITIES,
} from "@ptp/shared";

/*
 * Auth tables follow Better Auth's schema. Content tables point at `user.id` through `author_id`.
 */

export const poemGenre = pgEnum("poem_genre", POEM_GENRES);
export const bookStatus = pgEnum("book_status", BOOK_STATUSES);
export const sectionKind = pgEnum("section_kind", SECTION_KINDS);
export const sectionStatus = pgEnum("section_status", SECTION_STATUSES);
export const visibility = pgEnum("visibility", VISIBILITIES);
export const noteKind = pgEnum("note_kind", NOTE_KINDS);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** "reader" for everyone who registers; "author" only for the account the seed script creates. */
  role: text("role").notNull().default("reader"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** How often each visitor has tried to sign in lately, shared by every running copy of the API. */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

const id = () =>
  uuid("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const deletedAt = () => timestamp("deleted_at", { withTimezone: true });

export const books = pgTable(
  "books",
  {
    id: id(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    slug: text("slug").notNull(),
    logline: text("logline"),
    blurb: text("blurb"),
    genre: text("genre"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    coverStyle: jsonb("cover_style"),
    status: bookStatus("status").notNull().default("outline"),
    visibility: visibility("visibility").notNull().default("private"),
    shelfPosition: integer("shelf_position").notNull().default(0),
    wordCount: integer("word_count").notNull().default(0),
    priceCents: integer("price_cents"),
    currency: text("currency"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    uniqueIndex("books_slug_unique").on(t.slug),
    index("books_author_idx").on(t.authorId, t.shelfPosition),
  ],
);

/** Chapters, prologue, interludes and epilogue of a book. `synopsis` is the short "presumed description". */
export const sections = pgTable(
  "sections",
  {
    id: id(),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    kind: sectionKind("kind").notNull().default("chapter"),
    number: integer("number"),
    position: integer("position").notNull().default(0),
    title: text("title").notNull().default(""),
    synopsis: text("synopsis").notNull().default(""),
    content: jsonb("content"),
    contentText: text("content_text").notNull().default(""),
    wordCount: integer("word_count").notNull().default(0),
    status: sectionStatus("status").notNull().default("draft"),
    isFreePreview: boolean("is_free_preview").notNull().default(true),
    /** Optimistic concurrency: PATCH must send the version it read. */
    version: integer("version").notNull().default(1),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [index("sections_book_idx").on(t.bookId, t.position)],
);

export const poems = pgTable(
  "poems",
  {
    id: id(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    slug: text("slug").notNull(),
    genre: poemGenre("genre").notNull().default("emotional"),
    content: jsonb("content"),
    contentText: text("content_text").notNull().default(""),
    /** Background media, preset, overlay, blur, focal point, ornament, template, font, alignment. */
    aesthetic: jsonb("aesthetic"),
    status: sectionStatus("status").notNull().default("draft"),
    visibility: visibility("visibility").notNull().default("private"),
    isFavourite: boolean("is_favourite").notNull().default(false),
    version: integer("version").notNull().default(1),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [
    uniqueIndex("poems_slug_unique").on(t.slug),
    index("poems_author_genre_idx").on(t.authorId, t.genre),
  ],
);

export const ideas = pgTable(
  "ideas",
  {
    id: id(),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    body: jsonb("body"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ribbon: text("ribbon"),
    isFavourite: boolean("is_favourite").notNull().default(false),
    bookId: uuid("book_id").references(() => books.id, { onDelete: "set null" }),
    poemId: uuid("poem_id").references(() => poems.id, { onDelete: "set null" }),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    deletedAt: deletedAt(),
  },
  (t) => [index("ideas_author_idx").on(t.authorId, t.position)],
);

/** Saved copies of a chapter or poem, taken when it is finished and every few saves. */
export const revisions = pgTable(
  "revisions",
  {
    id: id(),
    targetType: text("target_type").notNull(), // "section" | "poem"
    targetId: uuid("target_id").notNull(),
    version: integer("version").notNull(),
    title: text("title").notNull().default(""),
    content: jsonb("content"),
    contentText: text("content_text").notNull().default(""),
    reason: text("reason").notNull().default("autosave"),
    createdAt: createdAt(),
  },
  (t) => [index("revisions_target_idx").on(t.targetType, t.targetId, t.createdAt)],
);

/** One like per anonymous device per work. `deviceHash` is a hash, never the raw device id. */
export const likes = pgTable(
  "likes",
  {
    id: id(),
    targetType: text("target_type").notNull(), // "book" | "poem"
    targetId: uuid("target_id").notNull(),
    deviceHash: text("device_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("likes_unique").on(t.targetType, t.targetId, t.deviceHash)],
);

/** Story Notes: one text per kind per book (plot, summary, characters, world, research). */
export const notes = pgTable(
  "notes",
  {
    id: id(),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    kind: noteKind("kind").notNull(),
    body: text("body").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("notes_book_kind").on(t.bookId, t.kind)],
);

/**
 * One mobile money payment attempt. The browser never decides that a payment succeeded: only the
 * provider's callback or a status check made by the server moves it out of "pending".
 */
export const payments = pgTable(
  "payments",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("UGX"),
    network: text("network").notNull(), // "mtn" | "airtel"
    /** Only the last digits are kept, enough to recognise it on a receipt. */
    phoneHint: text("phone_hint").notNull(),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref"),
    status: text("status").notNull().default("pending"), // pending | successful | failed
    failureReason: text("failure_reason"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("payments_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("payments_provider_ref").on(t.provider, t.providerRef),
  ],
);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** Covers and poem backgrounds the author uploads. Shrunk in the browser before they arrive. */
export const pictures = pgTable("pictures", {
  id: id(),
  authorId: text("author_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  bytes: bytea("bytes").notNull(),
  createdAt: createdAt(),
});

/** What a reader may read. A successful payment grants one; the author can grant one too. */
export const entitlements = pgTable(
  "entitlements",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    paymentId: uuid("payment_id").references(() => payments.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("entitlements_unique").on(t.userId, t.bookId)],
);
