import { CursorSwirl } from "@ptp/ui/motion";
import { lazy, Suspense, type ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router";
import { NotFound } from "./pages/NotFound";

// Each area loads when it is opened, so the first page a visitor sees stays small.
const PublicLayout = lazy(() =>
  import("./read/PublicLayout").then((m) => ({ default: m.PublicLayout })),
);
const SignIn = lazy(() => import("./pages/SignIn").then((m) => ({ default: m.SignIn })));
const Account = lazy(() => import("./pages/Account").then((m) => ({ default: m.Account })));
const Register = lazy(() => import("./pages/SignIn").then((m) => ({ default: m.Register })));
const StudioHome = lazy(() =>
  import("./pages/StudioHome").then((m) => ({ default: m.StudioHome })),
);
const StudioProgress = lazy(() =>
  import("./pages/StudioProgress").then((m) => ({ default: m.StudioProgress })),
);
const Read = lazy(() => import("./read/Read").then((m) => ({ default: m.Read })));
const Home = lazy(() => import("./read/Home").then((m) => ({ default: m.Home })));
const ReadBook = lazy(() => import("./read/ReadBook").then((m) => ({ default: m.ReadBook })));
const ReadChapter = lazy(() =>
  import("./read/ReadChapter").then((m) => ({ default: m.ReadChapter })),
);
// The book view: full-screen pages that turn. Loaded only when a reader opens it.
const BookView = lazy(() => import("./read/BookView").then((m) => ({ default: m.BookView })));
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
        <Route path="sign-in" element={later(<SignIn />)} />
        <Route path="register" element={later(<Register />)} />
        <Route path="account" element={later(<Account />)} />
        {/* The book view takes the whole screen, outside the Reading Room's frame. */}
        <Route path="read/n/:slug/:chapterId/pages" element={later(<BookView />)} />
        {/* Readers' side: the front page and the whole Reading Room share one frame. */}
        <Route element={later(<PublicLayout />)}>
          <Route index element={later(<Home />)} />
          <Route path="read">
            <Route index element={later(<Read />)} />
            <Route path="n/:slug" element={later(<ReadBook />)} />
            <Route path="n/:slug/:chapterId" element={later(<ReadChapter />)} />
            <Route path="p/:slug" element={later(<ReadPoem />)} />
          </Route>
        </Route>
        <Route path="reading-room" element={<Navigate to="/read" replace />} />
        {/* Writer's side: the studio, for the author's account only. The guard sits outside the
            shell, so a reader never sees the studio's sidebar or dock. */}
        <Route element={<RequireAuthor />}>
          <Route element={<AppShell />}>
            <Route path="studio" element={later(<StudioHome />)} />
            <Route path="studio/progress" element={later(<StudioProgress />)} />
            <Route path="studio/chapters/:id" element={later(<WritePage />)} />
            <Route path="library" element={later(<Library />)} />
            <Route path="library/:id" element={later(<BookWorkspace />)} />
            <Route path="poems" element={later(<Poems />)} />
            <Route path="poems/:id" element={later(<PoemEditor />)} />
            <Route path="ideas" element={later(<CreativeBox />)} />
            <Route path="trash" element={later(<TrashPage />)} />
          </Route>
        </Route>
        <Route element={<AppShell />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
