import { Route, Routes } from "react-router";
import { Landing } from "./pages/Landing";
import { SignIn } from "./pages/SignIn";
import { WritePage } from "./pages/WritePage";
import { NotFound } from "./pages/NotFound";
import { SectionPage } from "./pages/SectionPage";
import { StudioProgress } from "./pages/StudioProgress";
import { AppShell } from "./shell/AppShell";

export function App() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route path="sign-in" element={<SignIn />} />
      <Route element={<AppShell />}>
        <Route path="studio" element={<StudioProgress />} />
        <Route path="studio/chapters/:id" element={<WritePage />} />
        <Route
          path="library"
          element={
            <SectionPage
              title="Library"
              blurb="Your novels will live on this shelf, covers facing out."
            />
          }
        />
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
          path="ideas"
          element={
            <SectionPage
              title="Creative Box"
              blurb="Ideas, plots and summaries, kept until you need them."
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
