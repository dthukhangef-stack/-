"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SidebarNav } from "./SidebarNav";
import { QuickBrainDumpModal } from "./QuickBrainDumpModal";
import { TodayView } from "./TodayView";
import { InboxView } from "./InboxView";
import { WorkProjectsView } from "./WorkProjectsView";
import { PlannerView } from "./PlannerView";
import { SecondBrainView } from "./SecondBrainView";
import { LibraryReaderView } from "./LibraryReaderView";
import { FinanceView, HouseholdView } from "./HouseholdFinanceView";
import { UxAuditView } from "./UxAuditView";
import type {
  UkladSection,
  UkladSnapshot,
  UkladTheme,
} from "@/lib/uklad-types";

export function UkladShell({
  initialSnapshot,
}: {
  initialSnapshot: UkladSnapshot;
}) {
  const [snapshot, setSnapshot] = useState<UkladSnapshot>(initialSnapshot);
  const [activeSection, setActiveSection] = useState<UkladSection>("today");
  const [theme, setTheme] = useState<UkladTheme>("day");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);

  // Cross-section jump state
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(
    initialSnapshot.projects[0]?.id ?? null,
  );
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(
    initialSnapshot.notes[0]?.id ?? null,
  );
  const [selectedBookId, setSelectedBookId] = useState<number | null>(
    initialSnapshot.books[0]?.id ?? null,
  );

  // Persistent Focus Session Timer across all screens
  const [focusTimer, setFocusTimer] = useState<{
    active: boolean;
    paused: boolean;
    secondsLeft: number;
    taskId: number | null;
    taskTitle: string;
  }>({
    active: false,
    paused: false,
    secondsLeft: 25 * 60,
    taskId: null,
    taskTitle: "",
  });

  // Calm Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Sync theme with HTML root attribute
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("uklad_theme_v2") as UkladTheme | null;
      if (saved === "day" || saved === "evening" || saved === "night") {
        setTheme(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-uklad-theme", theme);
    try {
      window.localStorage.setItem("uklad_theme_v2", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Global Cmd+K / Ctrl+K shortcut for instant Brain Dump
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickCaptureOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const performAction = useCallback(
    async (payload: Record<string, unknown>, toastMsg?: string) => {
      try {
        const res = await fetch("/api/uklad", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          ok: boolean;
          snapshot?: UkladSnapshot;
          error?: string;
        };
        if (data.ok && data.snapshot) {
          setSnapshot(data.snapshot);
          if (toastMsg) showToast(toastMsg);
        } else {
          showToast(data.error || "Не удалось сохранить изменение");
        }
      } catch {
        showToast("Ошибка соединения с сервером");
      }
    },
    [showToast],
  );

  // Tick focus timer
  useEffect(() => {
    if (!focusTimer.active || focusTimer.paused) return;
    const id = window.setInterval(() => {
      setFocusTimer((prev) => {
        if (!prev.active || prev.paused) return prev;
        if (prev.secondsLeft <= 1) {
          void performAction(
            { action: "complete_focus_session" },
            "Фокус-сессия завершена! Сделайте спокойный выдох и перерыв.",
          );
          return { ...prev, active: false, secondsLeft: 0 };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusTimer.active, focusTimer.paused, performAction]);

  const startFocus = useCallback(
    (taskId: number | null, title: string, minutes: number) => {
      setFocusTimer({
        active: true,
        paused: false,
        secondsLeft: Math.max(1, minutes) * 60,
        taskId,
        taskTitle: title,
      });
      showToast(`Фокус запущен на ${minutes} мин: «${title}»`);
    },
    [showToast],
  );

  const finishFocusTask = useCallback(() => {
    const tId = focusTimer.taskId;
    setFocusTimer((prev) => ({ ...prev, active: false }));
    void performAction(
      { action: "complete_focus_session", markTaskDoneId: tId ?? undefined },
      "Шаг выполнен, фокус-сессия засчитана!",
    );
  }, [focusTimer.taskId, performAction]);

  const openProject = useCallback((projectId: number) => {
    setSelectedProjectId(projectId);
    setActiveSection("work");
  }, []);

  const openNote = useCallback((noteId: number) => {
    setSelectedNoteId(noteId);
    setActiveSection("brain");
  }, []);

  const openBook = useCallback((bookId: number) => {
    setSelectedBookId(bookId);
    setActiveSection("library");
  }, []);

  const counts = {
    inbox: snapshot.inbox.length,
    todayOpen: snapshot.tasks.filter(
      (t) =>
        t.status !== "done" &&
        (t.scheduledDate === snapshot.todayKey || t.isTopFocus),
    ).length,
    activeProjects: snapshot.projects.filter(
      (p) => p.status === "active" || p.status === "planning",
    ).length,
    notes: snapshot.notes.length,
    unpaidBills: snapshot.bills.filter((b) => !b.paidThisMonth).length,
    homeToday: snapshot.household.filter((h) => h.dueToday && !h.done).length,
  };

  return (
    <div
      className="flex h-screen w-screen flex-col overflow-hidden lg:flex-row"
      style={{
        backgroundColor: "var(--bg-page)",
        color: "var(--ink-primary)",
      }}
    >
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        theme={theme}
        onChangeTheme={setTheme}
        onOpenQuickCapture={() => setQuickCaptureOpen(true)}
        counts={counts}
        focusTimer={focusTimer}
        onTogglePauseFocus={() =>
          setFocusTimer((prev) => ({ ...prev, paused: !prev.paused }))
        }
        onStopFocus={() =>
          setFocusTimer((prev) => ({ ...prev, active: false }))
        }
        onFinishFocusTask={finishFocusTask}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      <main className="min-h-0 flex-1 overflow-y-auto">
        {activeSection === "today" && (
          <TodayView
            snapshot={snapshot}
            onAction={performAction}
            onNavigate={setActiveSection}
            onOpenProject={openProject}
            onOpenNote={openNote}
            onOpenBook={openBook}
            onStartFocus={startFocus}
          />
        )}

        {activeSection === "inbox" && (
          <InboxView snapshot={snapshot} onAction={performAction} />
        )}

        {activeSection === "work" && (
          <WorkProjectsView
            snapshot={snapshot}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
            onAction={performAction}
            onOpenNote={openNote}
            onStartFocus={startFocus}
          />
        )}

        {activeSection === "planner" && (
          <PlannerView
            snapshot={snapshot}
            onAction={performAction}
            onOpenProject={openProject}
            onOpenNote={openNote}
            onStartFocus={startFocus}
          />
        )}

        {activeSection === "brain" && (
          <SecondBrainView
            snapshot={snapshot}
            selectedNoteId={selectedNoteId}
            onSelectNote={setSelectedNoteId}
            onAction={performAction}
            onOpenProject={openProject}
            onOpenBook={openBook}
          />
        )}

        {activeSection === "library" && (
          <LibraryReaderView
            snapshot={snapshot}
            selectedBookId={selectedBookId}
            onSelectBook={setSelectedBookId}
            onAction={performAction}
          />
        )}

        {activeSection === "household" && (
          <HouseholdView snapshot={snapshot} onAction={performAction} />
        )}

        {activeSection === "finance" && (
          <FinanceView snapshot={snapshot} onAction={performAction} />
        )}

        {activeSection === "audit" && (
          <UxAuditView onNavigate={setActiveSection} />
        )}
      </main>

      <QuickBrainDumpModal
        open={quickCaptureOpen}
        onClose={() => setQuickCaptureOpen(false)}
        projects={snapshot.projects}
        todayKey={snapshot.todayKey}
        onAction={performAction}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl px-4 py-3 text-sm font-medium shadow-xl"
          style={{
            backgroundColor: "var(--ink-primary)",
            color: "var(--bg-surface)",
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
