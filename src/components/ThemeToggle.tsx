"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const THEME_STORAGE_KEY = "tokenmeter_theme";
const THEME_EVENT = "tokenmeter-theme-change";

type ThemeMode = "light" | "dark";

function subscribe(callback: () => void): () => void {
  const handleEvent = () => callback();
  window.addEventListener(THEME_EVENT, handleEvent);
  window.addEventListener("storage", handleEvent);
  return () => {
    window.removeEventListener(THEME_EVENT, handleEvent);
    window.removeEventListener("storage", handleEvent);
  };
}

function getSnapshot(): ThemeMode {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): ThemeMode {
  return "light";
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function setTheme(next: ThemeMode) {
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="liquid-glass-subtle inline-flex items-center rounded-full p-0.5"
    >
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setTheme("light")}
        aria-label="Switch to light mode"
        aria-pressed={mode === "light"}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
          mode === "light"
            ? "liquid-pill text-zinc-950"
            : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        }`}
      >
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Light</span>
      </button>
      <button
        type="button"
        suppressHydrationWarning
        onClick={() => setTheme("dark")}
        aria-label="Switch to dark mode"
        aria-pressed={mode === "dark"}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
          mode === "dark"
            ? "liquid-pill text-zinc-950 dark:text-white"
            : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        }`}
      >
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Dark</span>
      </button>
    </div>
  );
}
