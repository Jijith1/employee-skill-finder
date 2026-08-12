"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Users, FolderKanban, Menu, X } from "lucide-react";
import { useState } from "react";

export default function Sidebar() {
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "employees";
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed left-4 top-20 z-40 rounded-lg border bg-sidebar p-2 shadow-md lg:hidden"
      >
        <Menu size={20} />
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r bg-sidebar p-4 transition-transform duration-200 lg:static lg:min-h-[calc(100vh-4rem)] lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <span className="font-semibold">SkillMatch</span>

          <button
            onClick={() => setOpen(false)}
            className="rounded-lg p-2 hover:bg-muted"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="space-y-2">
          <Link
            href="/?tab=employees"
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
              tab === "employees"
                ? "bg-primary text-primary-foreground"
                : "text-sidebar-foreground hover:bg-muted"
            }`}
          >
            <Users size={18} />
            Employees
          </Link>

          <Link
            href="/?tab=projects"
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
              tab === "projects"
                ? "bg-primary text-primary-foreground"
                : "text-sidebar-foreground hover:bg-muted"
            }`}
          >
            <FolderKanban size={18} />
            Projects
          </Link>
        </nav>
      </aside>
    </>
  );
}