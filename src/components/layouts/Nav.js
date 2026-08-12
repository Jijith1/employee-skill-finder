"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export default function Nav() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const isDark = saved === "dark";

    document.documentElement.classList.toggle("dark", isDark);
    setDark(isDark);
  }, []);

  const toggleDark = () => {
    const next = !dark;

    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  };

  return (
    <nav className="flex h-16 items-center justify-between border-b bg-background px-6">
      <div className="flex items-center gap-8">
        <span className="text-lg font-semibold">SkillMatch</span>

  
      </div>

      <button
        onClick={toggleDark}
        className="rounded-lg border p-2 hover:bg-muted"
        aria-label="Toggle dark mode"
      >
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </nav>
  );
}