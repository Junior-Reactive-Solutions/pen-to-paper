import { CursorSwirl } from "@ptp/ui/motion";
import { lazy, Suspense, type ReactElement } from "react";
import { Route, Routes } from "react-router";
import { Landing } from "./pages/Landing";
import { SignIn } from "./pages/SignIn";
import { WritePage } from "./pages/WritePage";
import { NotFound } from "./pages/NotFound";
import { SectionPage } from "./pages/SectionPage";
import { StudioProgress } from "./pages/StudioProgress";
import { BookWorkspace } from "./pages/BookWorkspace";
import { CreativeBox } from "./pages/CreativeBox";
import { Library } from "./pages/Library";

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
import { TrashPage } from "./pages/TrashPage";
import { RequireAuthor } from "./features/RequireAuthor";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <>
      <CursorSwirl />
      <Routes>
        <Route index element={<Landing />} />
        <Route path="sign-in" element={<SignIn />} />
        <Route element={<AppShell />}>
          <Route path="studio" element={<StudioProgress />} />
          <Route element={<RequireAuthor />}>
            <Route path="studio/chapters/:id" element={<WritePage />} />
            <Route path="library" element={<Library />} />
            <Route path="library/:id" element={<BookWorkspace />} />
            <Route path="poems" element={later(<Poems />)} />
            <Route path="poems/:id" element={later(<PoemEditor />)} />
            <Route path="ideas" element={<CreativeBox />} />
            <Route path="trash" element={<TrashPage />} />
          </Route>
          <Route
            path="poems"
            element={
              <SectionPage
                title="Poems"
                blurb="Poems sorted by genre, each with its own background."
              />
            }
          />
          <Route
            path="reading-room"
            element={
              <SectionPage
                title="Reading Room"
                blurb="Where readers will find your published work."
              />
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
