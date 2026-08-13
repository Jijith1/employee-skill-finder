"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Employees from "@/components/Employees";
import Projects from "@/components/Projects"

function HomeContent() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "employees";

  return (
    <div className="flex min-h-full">
      <Sidebar />

      <main className="min-w-0 flex-1">
        {tab === "projects" ? <Projects /> : <Employees />}
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}