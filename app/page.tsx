import { Suspense } from "react";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="wrap">
          <div className="shimmer" style={{ height: 480 }} />
        </main>
      }
    >
      <Dashboard />
    </Suspense>
  );
}
