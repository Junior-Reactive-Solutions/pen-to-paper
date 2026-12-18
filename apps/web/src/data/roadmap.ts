export type StepState = "done" | "doing" | "todo";

export interface Phase {
  id: number;
  name: string;
  summary: string;
  state: StepState;
}

/** Where the build stands. Update this list as each phase lands. */
export const PHASES: Phase[] = [
  {
    id: 0,
    name: "Foundations",
    summary: "Repo, database, API, app shell, CI, Vercel and Neon.",
    state: "done",
  },
  {
    id: 1,
    name: "Design system",
    summary: "Tokens, icons, the 10 signature animations and the Motion Lab.",
    state: "done",
  },
  {
    id: 2,
    name: "Accounts and data",
    summary: "Sign-in, the full schema, covers and image uploads.",
    state: "done",
  },
  {
    id: 3,
    name: "Writing studio",
    summary: "Library shelf, chapters, story notes, Creative Box, autosave, trash.",
    state: "done",
  },
  {
    id: 4,
    name: "Poetry studio",
    summary: "Eight moods, backgrounds and the look panel.",
    state: "done",
  },
  {
    id: 5,
    name: "Reading Room",
    summary: "Publishing, the public reader, likes, search and share cards.",
    state: "done",
  },
  {
    id: 6,
    name: "Polish and launch",
    summary: "Speed budgets, accessibility checks, backups, author guide.",
    state: "done",
  },
  {
    id: 7,
    name: "Readers and billing",
    summary: "Reader accounts, the paywall and mobile money through an aggregator.",
    state: "doing",
  },
];

export interface Check {
  label: string;
  state: StepState;
  /** Who it waits on. */
  owner?: "author" | "build";
}

/** The phase in progress, step by step. */
export const CURRENT_CHECKS: Check[] = [
  { label: "Reader accounts with registration, kept apart from the author", state: "done" },
  { label: "Reader home page and a separate writer's desk", state: "done" },
  { label: "Sample novels and poems to show the Reading Room", state: "done" },
  { label: "Paywall: free preview chapters, then the full book", state: "done" },
  { label: "Mobile money checkout, tested with a simulated aggregator", state: "done" },
  { label: "Choose the aggregator and open a merchant account", state: "todo", owner: "author" },
  { label: "Connect the chosen aggregator's live adapter", state: "todo", owner: "build" },
  { label: "Upgrade Vercel to Pro before taking money", state: "todo", owner: "author" },
];

/** Waiting before the site can go public. */
export const OPEN_ITEMS: Check[] = [
  { label: "Add BETTER_AUTH_SECRET and Cloudinary keys on Vercel", state: "todo", owner: "author" },
  {
    label: "Apply the reader accounts and billing update to the live database",
    state: "todo",
    owner: "author",
  },
  { label: "Create the author account on the live database", state: "todo", owner: "author" },
  { label: "Turn off Vercel Authentication so readers can visit", state: "todo", owner: "author" },
  { label: "Rotate the Neon password", state: "todo", owner: "author" },
  { label: "Choose a domain", state: "todo", owner: "author" },
  {
    label: "Editor extras: drag to reorder, inline images, focus mode",
    state: "todo",
    owner: "build",
  },
  {
    label: "Full-page sepia reader tint; calmer publish button colour",
    state: "todo",
    owner: "build",
  },
  { label: "Security review and a real-browser contrast pass", state: "todo", owner: "build" },
];

export const PORT_ROWS = [
  { name: "Web app", port: 7800 },
  { name: "API", port: 7801 },
  { name: "Motion Lab (Storybook)", port: 7806 },
  { name: "Database viewer", port: 7810 },
  { name: "Postgres", port: 7832 },
] as const;
