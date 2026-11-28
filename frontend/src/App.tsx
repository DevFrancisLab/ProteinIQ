import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { AppShell } from "./components/layout/AppShell";
import { mainNav, otherNav } from "./components/layout/navigation";
import { CardSkeleton } from "./components/ui/States";

const Styleguide = lazy(() => import("./pages/styleguide/Styleguide"));
const StudioPage = lazy(() => import("./pages/studio/StudioPage"));
const InsightsPage = lazy(() => import("./pages/insights/InsightsPage"));
const WorkspacePage = lazy(() => import("./pages/workspace/WorkspacePage"));
const ProductIdeasPage = lazy(() => import("./pages/ideas/ProductIdeasPage"));
const ConsumerResearchPage = lazy(() => import("./pages/research/ConsumerResearchPage"));

/** Placeholder for pages that are intentionally not built until the style guide is approved. */
function NotBuilt() {
  const { pathname } = useLocation();
  const entry = [...mainNav, ...otherNav].find((e) => e.to === pathname);
  return (
    <AppShell title={entry?.title ?? "Page not found"} subtitle={entry?.subtitle ?? "This address does not match a page."}>
      <section className="rounded-card bg-surface p-6 shadow-card">
        <h2 className="text-card-title text-ink-900">{entry ? "Not built yet" : "Not found"}</h2>
        <p className="mt-1 text-body text-ink-700">
          {entry
            ? "This page will be built after the style guide is approved."
            : "Use the navigation to open a section."}
        </p>
      </section>
    </AppShell>
  );
}

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <CardSkeleton label="Loading page" />
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Navigate to="/studio" replace />} />
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="/ideas" element={<ProductIdeasPage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/research" element={<ConsumerResearchPage />} />
        <Route path="/styleguide" element={<Styleguide />} />
        <Route path="*" element={<NotBuilt />} />
      </Routes>
    </Suspense>
  );
}
