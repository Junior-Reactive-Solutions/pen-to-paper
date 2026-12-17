export type StepState = "done" | "doing" | "todo";

export interface Phase {
  id: number;
  name: string;
  summary: string;
  state: StepState;
}

export const PHASES: Phase[] = [
  { id: 0, name: "Foundations", summary: "Repo, database, API, app shell, CI.", state: "doing" },
  {
    id: 1,
    name: "Design system",
    summary: "Tokens, icons and the 10 signature animations.",
    state: "todo",
  },
  {
    id: 2,
    name: "Accounts and data",
    summary: "Sign-in, full schema, covers and image uploads.",
    state: "todo",
  },
  {
    id: 3,
    name: "Writing studio",
    summary: "Library shelf, chapters, Creative Box, autosave.",
    state: "todo",
  },
  {
    id: 4,
    name: "Poetry studio",
    summary: "Eight genres, backgrounds and aesthetic designs.",
    state: "todo",
  },
  {
    id: 5,
    name: "Reading Room",
    summary: "Preview, publishing, public reader and sharing.",
    state: "todo",
  },
  {
    id: 6,
    name: "Polish and launch",
    summary: "Accessibility, speed, backups, author guide.",
    state: "todo",
  },
  { id: 7, name: "Billing", summary: "Paid reading, when you are ready.", state: "todo" },
];

export interface Check {
  label: string;
  state: StepState;
}

export const PHASE_ZERO_CHECKS: Check[] = [
  { label: "Project folder, git and repo link", state: "done" },
  { label: "Monorepo with web, API and shared packages", state: "done" },
  { label: "Local database on port 7832", state: "done" },
  { label: "First migration: books, chapters, poems, ideas", state: "done" },
  { label: "API with a health check on port 7801", state: "done" },
  { label: "Web app on port 7800 with the colour tokens", state: "done" },
  { label: "GitHub checks and templates written (run on first push)", state: "done" },
  { label: "Vercel, Render and Neon projects", state: "todo" },
];

export const PORT_ROWS = [
  { name: "Web app", port: 7800 },
  { name: "API", port: 7801 },
  { name: "Motion Lab (Storybook)", port: 7806 },
  { name: "Database viewer", port: 7810 },
  { name: "Postgres", port: 7832 },
] as const;
