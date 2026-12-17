import { CursorSwirl } from "@ptp/ui/motion";
import { lazy, Suspense, type ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router";
import { Landing } from "./pages/Landing";
import { SignIn } from "./pages/SignIn";
import { NotFound } from "./pages/NotFound";
import { StudioProgress } from "./pages/StudioProgress";

// Each area loads when it is opened, so the first page a visitor sees stays small.
const PublicLayout = lazy(() =>
  import("./read/PublicLayout").then((m) => ({ default: m.PublicLayout })),
);
const Read = lazy(() => import("./read/Read").then((m) => ({ default: m.Read })));
const ReadBook = lazy(() => import("./read/ReadBook").then((m) => ({ default: m.ReadBook })));
const ReadChapter = lazy(() =>
  import("./read/ReadChapter").then((m) => ({ default: m.ReadChapter })),
);
const ReadPoem = lazy(() => import("./read/ReadPoem").then((m) => ({ default: m.ReadPoem })));
const BookWorkspace = lazy(() =>
  import("./pages/BookWorkspace").then((m) => ({ default: m.BookWorkspace })),
);
const CreativeBox = lazy(() =>
  import("./pages/CreativeBox").then((m) => ({ default: m.CreativeBox })),
);
const Library = lazy(() => import("./pages/Library").then((m) => ({ default: m.Library })));
const TrashPage = lazy(() => import("./pages/TrashPage").then((m) => ({ default: m.TrashPage })));
const WritePage = lazy(() => import("./pages/WritePage").then((m) => ({ default: m.WritePage })));
// The poetry pages carry extra fonts and the look panel, so they load only when opened.
const Poems = lazy(() => import("./pages/Poems").then((m) => ({ default: m.Poems })));
const PoemEditor = lazy(() =>
  import("./pages/PoemEditor").then((m) => ({ default: m.PoemEditor })),
);
const later = (el: ReactElement) => (
  <Suspense
    fallback={
      <p aria-busy="true" className="text-body text-sepia">
        One moment…
      </p>
    }
  >
    {el}
  </Suspense>
);
import { RequireAuthor } from "./features/RequireAuthor";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <>
      <CursorSwirl />
      <Routes>
        <Route index element={<Landing />} />
        <Route path="sign-in" element={<SignIn />} />
        <Route path="read" element={later(<PublicLayout />)}>
          <Route index element={later(<Read />)} />
          <Route path="n/:slug" element={later(<ReadBook />)} />
          <Route path="n/:slug/:chapterId" element={later(<ReadChapter />)} />
          <Route path="p/:slug" element={later(<ReadPoem />)} />
        </Route>
        <Route path="reading-room" element={<Navigate to="/read" replace />} />
        <Route element={<AppShell />}>
          <Route path="studio" element={<StudioProgress />} />
          <Route element={<RequireAuthor />}>
            <Route path="studio/chapters/:id" element={later(<WritePage />)} />
            <Route path="library" element={later(<Library />)} />
            <Route path="library/:id" element={later(<BookWorkspace />)} />
            <Route path="poems" element={later(<Poems />)} />
            <Route path="poems/:id" element={later(<PoemEditor />)} />
            <Route path="ideas" element={later(<CreativeBox />)} />
            <Route path="trash" element={later(<TrashPage />)} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
