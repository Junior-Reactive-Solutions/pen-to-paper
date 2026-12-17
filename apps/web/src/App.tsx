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
import { TrashPage } from "./pages/TrashPage";
import { RequireAuthor } from "./features/RequireAuthor";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route path="sign-in" element={<SignIn />} />
      <Route element={<AppShell />}>
        <Route path="studio" element={<StudioProgress />} />
        <Route element={<RequireAuthor />}>
          <Route path="studio/chapters/:id" element={<WritePage />} />
          <Route path="library" element={<Library />} />
          <Route path="library/:id" element={<BookWorkspace />} />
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
  );
}
