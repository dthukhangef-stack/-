"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Briefcase,
  Check,
  Clock,
  Home,
  Inbox,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Star,
  Wallet,
} from "lucide-react";
import {
  computeProjectProgress,
  ENERGY_META,
  formatFullRuDay,
  getAccentDotColor,
} from "@/lib/uklad-helpers";
import type { UkladSection, UkladSnapshot } from "@/lib/uklad-types";

interface TodayViewProps {
  snapshot: UkladSnapshot;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
  onNavigate: (section: UkladSection) => void;
  onOpenProject: (projectId: number) => void;
  onOpenNote: (noteId: number) => void;
  onOpenBook: (bookId: number) => void;
  onStartFocus: (taskId: number | null, title: string, minutes: number) => void;
}

export function TodayView({
  snapshot,
  onAction,
  onNavigate,
  onOpenProject,
  onOpenNote,
  onOpenBook,
  onStartFocus,
}: TodayViewProps) {
  const [quickThought, setQuickThought] = useState("");
  const [quickHint, setQuickHint] = useState<"thought" | "work" | "home">("thought");
  const [newTodayTask, setNewTodayTask] = useState("");
  const [editingIntention, setEditingIntention] = useState(false);
  const [intentionDraft, setIntentionDraft] = useState(snapshot.dailyIntention);

  const { todayKey } = snapshot;

  const openTasks = snapshot.tasks.filter((t) => t.status !== "done");
  const overdueTasks = openTasks.filter(
    (t) => t.scheduledDate && t.scheduledDate < todayKey,
  );
  const todayTasks = openTasks.filter(
    (t) => t.scheduledDate === todayKey || t.isTopFocus,
  );
  const topFocusTasks = todayTasks.filter((t) => t.isTopFocus);
  const secondaryTodayTasks = todayTasks.filter((t) => !t.isTopFocus);
  const completedTodayCount = snapshot.tasks.filter(
    (t) => t.status === "done" && t.scheduledDate === todayKey,
  ).length;

  const activeProjects = snapshot.projects.filter(
    (p) => p.status === "active" || p.status === "planning",
  );
  const homeToday = snapshot.household.filter((h) => h.dueToday && !h.done);
  const unpaidBills = snapshot.bills.filter((b) => !b.paidThisMonth);

  const totalIncome = snapshot.transactions
    .filter((tx) => tx.kind === "income")
    .reduce((acc, tx) => acc + tx.amount, 0);
  const totalExpense = snapshot.transactions
    .filter((tx) => tx.kind === "expense")
    .reduce((acc, tx) => acc + tx.amount, 0);
  const unpaidBillsSum = unpaidBills.reduce((acc, b) => acc + b.amount, 0);
  const safeFreeBalance = totalIncome - totalExpense - unpaidBillsSum;

  const readingBook =
    snapshot.books.find((b) => b.status === "reading") || snapshot.books[0] || null;

  const projectMap = new Map(snapshot.projects.map((p) => [p.id, p]));
  const noteMap = new Map(snapshot.notes.map((n) => [n.id, n]));

  const submitQuickDump = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickThought.trim();
    if (!clean) return;
    setQuickThought("");
    await onAction(
      { action: "add_inbox", text: clean, contextHint: quickHint },
      "Записано во Входящие — из головы можно отпустить.",
    );
  };

  const submitQuickTodayTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTodayTask.trim();
    if (!clean) return;
    setNewTodayTask("");
    await onAction(
      {
        action: "create_task",
        title: clean,
        scheduledDate: todayKey,
        isTopFocus: topFocusTasks.length < 3,
        energy: "steady",
        estimateMinutes: 20,
      },
      "Шаг добавлен в план на сегодня.",
    );
  };

  const saveIntention = async () => {
    setEditingIntention(false);
    await onAction(
      { action: "update_intention", dailyIntention: intentionDraft },
      "Ориентир дня обновлён.",
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      {/* Calm Day Header & Daily Intention */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 flex-1">
          <div
            className="text-xs font-semibold uppercase tracking-wider capitalize"
            style={{ color: "var(--accent-ink)" }}
          >
            Пульт дня · {formatFullRuDay(todayKey)}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Сегодня спокойно и по шагам
          </h1>

          {editingIntention ? (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                autoFocus
                value={intentionDraft}
                onChange={(e) => setIntentionDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void saveIntention();
                }}
                className="uklad-input min-w-[260px] flex-1 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => void saveIntention()}
                className="uklad-btn-primary px-3 py-1.5 text-xs"
              >
                Сохранить
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIntentionDraft(snapshot.dailyIntention);
                setEditingIntention(true);
              }}
              className="mt-1.5 inline-flex items-center gap-2 text-left text-[15px] transition hover:opacity-80"
              style={{ color: "var(--ink-secondary)" }}
              title="Нажмите, чтобы изменить главный настрой дня"
            >
              <span>«{snapshot.dailyIntention}»</span>
              <Pencil className="h-3.5 w-3.5 shrink-0 opacity-60" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="uklad-badge px-3 py-1.5 text-xs font-medium">
            Закрыто сегодня: <strong>{completedTodayCount}</strong>
          </span>
          <span className="uklad-badge px-3 py-1.5 text-xs font-medium">
            Фокус-сессий: <strong>{snapshot.focusSessionsCount}</strong>
          </span>
        </div>
      </header>

      {/* Instant 1-Line Brain Dump Bar (Zero Friction) */}
      <form
        onSubmit={submitQuickDump}
        className="uklad-card flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:p-4"
      >
        <div className="flex flex-1 items-center gap-2.5">
          <Inbox className="h-5 w-5 shrink-0" style={{ color: "var(--accent-ink)" }} />
          <input
            value={quickThought}
            onChange={(e) => setQuickThought(e.target.value)}
            placeholder="Выгрузить из головы любую мысль, поручение или покупку в 1 строку…"
            className="w-full bg-transparent text-[15px] focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-1">
            {(
              [
                { id: "thought", label: "Мысль" },
                { id: "work", label: "По работе" },
                { id: "home", label: "Дом" },
              ] as const
            ).map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setQuickHint(tag.id)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium transition"
                style={{
                  backgroundColor:
                    quickHint === tag.id ? "var(--accent-soft)" : "var(--bg-subtle)",
                  color:
                    quickHint === tag.id ? "var(--accent-ink)" : "var(--ink-muted)",
                }}
              >
                {tag.label}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={!quickThought.trim()}
            className="uklad-btn-primary shrink-0 px-4 py-2 text-xs sm:text-sm"
          >
            Выгрузить
          </button>
        </div>
      </form>

      {/* 4 Calm System Indicators */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("planner")}
          className="uklad-card p-4 text-left transition hover:opacity-95"
        >
          <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
            Главный фокус дня
          </div>
          <div className="mt-1 text-xl font-bold">
            {topFocusTasks.length} <span className="text-sm font-normal">из 3 шагов</span>
          </div>
          <div className="mt-1 text-xs" style={{ color: "var(--accent-ink)" }}>
            Всего на сегодня: {todayTasks.length}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("inbox")}
          className="uklad-card p-4 text-left transition hover:opacity-95"
        >
          <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
            Входящие (корзина мыслей)
          </div>
          <div className="mt-1 text-xl font-bold">{snapshot.inbox.length}</div>
          <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
            {snapshot.inbox.length > 0 ? "Разобрать в 1 клик →" : "Голова чиста"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("work")}
          className="uklad-card p-4 text-left transition hover:opacity-95"
        >
          <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
            Работа и проекты
          </div>
          <div className="mt-1 text-xl font-bold">{activeProjects.length} в работе</div>
          <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
            С якорями контекста →
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("finance")}
          className="uklad-card p-4 text-left transition hover:opacity-95"
        >
          <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
            Свободно после счетов
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums">
            {safeFreeBalance.toLocaleString("ru-RU")} ₽
          </div>
          <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
            {unpaidBills.length > 0
              ? `К оплате счетов: ${unpaidBills.length}`
              : "Все счета закрыты"}
          </div>
        </button>
      </section>

      {/* Gentle Overdue Recovery Banner */}
      {overdueTasks.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
          style={{
            backgroundColor: "var(--warm-soft)",
            border: "1px solid var(--warm-border)",
            color: "var(--warm-ink)",
          }}
        >
          <div className="text-sm">
            <strong>Есть {overdueTasks.length} невыполненных шага с прошлых дней.</strong>{" "}
            Перенесите их на сегодня одним нажатием без чувства вины.
          </div>
          <button
            type="button"
            onClick={() =>
              void onAction(
                { action: "move_overdue_to_today" },
                "Просроченные дела бережно перенесены на сегодня.",
              )
            }
            className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Перенести на сегодня
          </button>
        </div>
      )}

      {/* Main Two-Column Operational Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.9fr)]">
        {/* LEFT: Today's Action Stream */}
        <div className="space-y-6">
          {/* Top-3 Priority Focus Block */}
          <section className="uklad-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Главные 3 шага на сегодня</h2>
                <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
                  Если сделать только это — день уже прошёл не зря.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("planner")}
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent-ink)" }}
              >
                Открыть Планер →
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {topFocusTasks.length > 0 ? (
                topFocusTasks.map((task) => {
                  const proj = task.projectId ? projectMap.get(task.projectId) : null;
                  const note = task.linkedNoteId ? noteMap.get(task.linkedNoteId) : null;
                  return (
                    <article key={task.id} className="uklad-raised p-4 transition">
                      <div className="flex items-start gap-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            void onAction(
                              { action: "toggle_task_done", id: task.id },
                              "Главный шаг выполнен!",
                            )
                          }
                          aria-label="Отметить выполненным"
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition"
                          style={{
                            borderColor: "var(--accent)",
                          }}
                        >
                          {task.status === "done" && <Check className="h-4 w-4" />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-[16px] font-semibold leading-snug">
                              {task.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() =>
                                onStartFocus(
                                  task.id,
                                  task.title,
                                  task.estimateMinutes || 25,
                                )
                              }
                              className="uklad-btn-primary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>{task.estimateMinutes || 25} мин</span>
                            </button>
                          </div>

                          {task.notes && (
                            <p
                              className="mt-1 line-clamp-2 text-sm"
                              style={{ color: "var(--ink-secondary)" }}
                            >
                              {task.notes}
                            </p>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                            {proj && (
                              <button
                                type="button"
                                onClick={() => onOpenProject(proj.id)}
                                className="uklad-badge-accent inline-flex items-center gap-1.5 px-2.5 py-1 font-medium hover:opacity-85"
                              >
                                <Briefcase className="h-3 w-3" />
                                <span>{proj.title}</span>
                              </button>
                            )}

                            {note && (
                              <button
                                type="button"
                                onClick={() => onOpenNote(note.id)}
                                className="uklad-badge inline-flex items-center gap-1.5 px-2.5 py-1 font-medium hover:opacity-85"
                              >
                                <BrainCircuit className="h-3 w-3" />
                                <span>Опора: {note.title}</span>
                              </button>
                            )}

                            <span
                              className="inline-flex items-center gap-1"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              <Clock className="h-3.5 w-3.5" />
                              {task.scheduledTime ? `${task.scheduledTime} · ` : ""}
                              {ENERGY_META[task.energy].label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div
                  className="rounded-xl border border-dashed p-5 text-center text-sm"
                  style={{
                    borderColor: "var(--border-strong)",
                    color: "var(--ink-secondary)",
                  }}
                >
                  Главные шаги на сегодня уже закрыты или ещё не выбраны. Отметьте звёздочкой до 3 задач ниже.
                </div>
              )}
            </div>

            {/* Quick Add Step Right on Today */}
            <form onSubmit={submitQuickTodayTask} className="mt-4 flex gap-2">
              <input
                value={newTodayTask}
                onChange={(e) => setNewTodayTask(e.target.value)}
                placeholder="Добавить конкретный шаг на сегодня…"
                className="uklad-input flex-1 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={!newTodayTask.trim()}
                className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Добавить</span>
              </button>
            </form>
          </section>

          {/* Secondary Today Tasks */}
          {secondaryTodayTasks.length > 0 && (
            <section className="uklad-card p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold">
                    Остальные дела дня ({secondaryTodayTasks.length})
                  </h2>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Второстепенные и лёгкие задачи — беритесь за них после главного фокуса
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {secondaryTodayTasks.map((task) => {
                  const proj = task.projectId ? projectMap.get(task.projectId) : null;
                  return (
                    <div
                      key={task.id}
                      className="uklad-raised flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void onAction(
                              { action: "toggle_task_done", id: task.id },
                              "Задача отмечена готовой.",
                            )
                          }
                          aria-label="Выполнить"
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2"
                          style={{ borderColor: "var(--border-strong)" }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[15px] font-medium">
                            {task.title}
                          </div>
                          <div
                            className="mt-0.5 flex flex-wrap items-center gap-2 text-xs"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {proj && <span>{proj.title}</span>}
                            <span>· {ENERGY_META[task.energy].short}</span>
                            {task.estimateMinutes && (
                              <span>· {task.estimateMinutes} мин</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void onAction(
                              { action: "toggle_task_top_focus", id: task.id },
                              "Поднято в Главные 3 шага дня.",
                            )
                          }
                          title="Поднять в Главный фокус дня"
                          className="uklad-btn-secondary p-1.5"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onStartFocus(
                              task.id,
                              task.title,
                              task.estimateMinutes || 15,
                            )
                          }
                          title="Запустить фокус"
                          className="uklad-btn-secondary p-1.5"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT: Work Context Pulse + Life Support */}
        <aside className="space-y-6">
          {/* Active Work Projects Pulse */}
          <section className="uklad-card p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase
                  className="h-4 w-4"
                  style={{ color: "var(--accent-ink)" }}
                />
                <h2 className="text-base font-bold">Пульс работы и проектов</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("work")}
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent-ink)" }}
              >
                Все проекты →
              </button>
            </div>

            <div className="space-y-3">
              {activeProjects.slice(0, 3).map((proj) => {
                const prog = computeProjectProgress(
                  proj.id,
                  snapshot.milestones,
                  snapshot.tasks,
                );
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onOpenProject(proj.id)}
                    className="uklad-raised block w-full p-3.5 text-left transition hover:opacity-95"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 truncate text-sm font-bold">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: getAccentDotColor(proj.accent) }}
                        />
                        <span className="truncate">{proj.title}</span>
                      </span>
                      <span
                        className="shrink-0 text-xs font-semibold tabular-nums"
                        style={{ color: "var(--accent-ink)" }}
                      >
                        {prog.pct}%
                      </span>
                    </div>

                    <div
                      className="mt-2 h-1.5 overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--bg-subtle)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${prog.pct}%`,
                          backgroundColor: "var(--accent)",
                        }}
                      />
                    </div>

                    {proj.nextStepHint && (
                      <p
                        className="mt-2 line-clamp-2 text-xs leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        <strong>Якорь:</strong> {proj.nextStepHint}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Life Support: Household & Shopping Today */}
          <section className="uklad-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Home className="h-4 w-4" style={{ color: "var(--accent-ink)" }} />
                <h2 className="text-base font-bold">Опора быта сегодня</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("household")}
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent-ink)" }}
              >
                Быт и покупки →
              </button>
            </div>

            {homeToday.length > 0 ? (
              <div className="space-y-2">
                {homeToday.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      void onAction(
                        { action: "toggle_household", id: item.id },
                        "Бытовое дело отмечено!",
                      )
                    }
                    className="uklad-raised flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition hover:opacity-90"
                  >
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded border"
                      style={{ borderColor: "var(--border-strong)" }}
                    />
                    <span className="flex-1 truncate">{item.title}</span>
                    <span
                      className="shrink-0 text-xs"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {item.kind === "shopping" ? "Покупка" : item.roomOrCategory}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
                На сегодня все домашние дела и покупки закрыты.
              </p>
            )}

            {unpaidBills.length > 0 && (
              <div
                className="mt-3.5 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs"
                style={{ backgroundColor: "var(--bg-subtle)" }}
              >
                <span className="flex items-center gap-2 truncate">
                  <Wallet className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    Счёт: {unpaidBills[0].title} ({unpaidBills[0].dueDayLabel})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate("finance")}
                  className="ml-2 shrink-0 font-semibold hover:underline"
                  style={{ color: "var(--accent-ink)" }}
                >
                  {unpaidBills[0].amount.toLocaleString("ru-RU")} ₽
                </button>
              </div>
            )}
          </section>

          {/* Compact Calm Reading Widget (replaces oversized hero banner!) */}
          {readingBook && (
            <button
              type="button"
              onClick={() => onOpenBook(readingBook.id)}
              className="uklad-card flex w-full items-center justify-between gap-3 p-4 text-left transition hover:opacity-95"
            >
              <div className="min-w-0">
                <div
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: "var(--accent-ink)" }}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Продолжить чтение · {readingBook.progressPct}%</span>
                </div>
                <div className="mt-1 truncate text-sm font-bold">
                  {readingBook.title}
                </div>
                <div
                  className="truncate text-xs"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {readingBook.author}
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--ink-muted)" }}
              />
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
