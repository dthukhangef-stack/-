"use client";

import React, { useMemo, useState } from "react";
import {
  BrainCircuit,
  Briefcase,
  Check,
  Clock,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  addDaysKey,
  ENERGY_META,
  formatRuDate,
  TASK_STATUS_META,
} from "@/lib/uklad-helpers";
import type {
  TaskDto,
  TaskEnergy,
  TaskStatus,
  UkladSnapshot,
} from "@/lib/uklad-types";

type HorizonTab = "today" | "week" | "backlog" | "overdue" | "done";

interface PlannerViewProps {
  snapshot: UkladSnapshot;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
  onOpenProject: (projectId: number) => void;
  onOpenNote: (noteId: number) => void;
  onStartFocus: (taskId: number | null, title: string, minutes: number) => void;
}

export function PlannerView({
  snapshot,
  onAction,
  onOpenProject,
  onOpenNote,
  onStartFocus,
}: PlannerViewProps) {
  const { todayKey } = snapshot;
  const tomorrowKey = addDaysKey(todayKey, 1);
  const weekLimitKey = addDaysKey(todayKey, 7);

  const [horizon, setHorizon] = useState<HorizonTab>("today");
  const [energyFilter, setEnergyFilter] = useState<"all" | TaskEnergy>("all");

  // Streamlined 1-line composer + progressive disclosure
  const [newTitle, setNewTitle] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [newNotes, setNewNotes] = useState("");
  const [newDateChoice, setNewDateChoice] = useState<"today" | "tomorrow" | "backlog" | "custom">("today");
  const [customDate, setCustomDate] = useState(tomorrowKey);
  const [newTime, setNewTime] = useState("");
  const [newMinutes, setNewMinutes] = useState("25");
  const [newEnergy, setNewEnergy] = useState<TaskEnergy>("steady");
  const [newProjectId, setNewProjectId] = useState("");
  const [newLinkedNoteId, setNewLinkedNoteId] = useState("");
  const [newTopFocus, setNewTopFocus] = useState(false);

  // Selected task inspector
  const [inspectId, setInspectId] = useState<number | null>(null);

  const projectMap = useMemo(
    () => new Map(snapshot.projects.map((p) => [p.id, p])),
    [snapshot.projects],
  );
  const noteMap = useMemo(
    () => new Map(snapshot.notes.map((n) => [n.id, n])),
    [snapshot.notes],
  );

  const counts = useMemo(() => {
    const open = snapshot.tasks.filter((t) => t.status !== "done");
    return {
      today: open.filter((t) => t.scheduledDate === todayKey || t.isTopFocus).length,
      week: open.filter(
        (t) =>
          t.scheduledDate &&
          t.scheduledDate > todayKey &&
          t.scheduledDate <= weekLimitKey,
      ).length,
      backlog: open.filter((t) => !t.scheduledDate && !t.isTopFocus).length,
      overdue: open.filter((t) => t.scheduledDate && t.scheduledDate < todayKey).length,
      done: snapshot.tasks.filter((t) => t.status === "done").length,
    };
  }, [snapshot.tasks, todayKey, weekLimitKey]);

  const visibleTasks = useMemo(() => {
    let list = snapshot.tasks;
    if (horizon === "done") {
      list = list.filter((t) => t.status === "done");
    } else {
      list = list.filter((t) => t.status !== "done");
      if (horizon === "today") {
        list = list.filter((t) => t.scheduledDate === todayKey || t.isTopFocus);
      } else if (horizon === "week") {
        list = list.filter(
          (t) =>
            t.scheduledDate &&
            t.scheduledDate > todayKey &&
            t.scheduledDate <= weekLimitKey,
        );
      } else if (horizon === "backlog") {
        list = list.filter((t) => !t.scheduledDate && !t.isTopFocus);
      } else if (horizon === "overdue") {
        list = list.filter((t) => t.scheduledDate && t.scheduledDate < todayKey);
      }
    }

    if (energyFilter !== "all") {
      list = list.filter((t) => t.energy === energyFilter);
    }

    return [...list].sort((a, b) => {
      if (a.isTopFocus !== b.isTopFocus) return a.isTopFocus ? -1 : 1;
      const da = a.scheduledDate || "9999-99-99";
      const db = b.scheduledDate || "9999-99-99";
      if (da !== db) return da.localeCompare(db);
      return (a.scheduledTime || "99:99").localeCompare(b.scheduledTime || "99:99");
    });
  }, [snapshot.tasks, horizon, energyFilter, todayKey, weekLimitKey]);

  const inspectedTask = useMemo(
    () => snapshot.tasks.find((t) => t.id === inspectId) || null,
    [snapshot.tasks, inspectId],
  );

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;

    let scheduledDate: string | null = todayKey;
    if (showDetails) {
      if (newDateChoice === "today") scheduledDate = todayKey;
      else if (newDateChoice === "tomorrow") scheduledDate = tomorrowKey;
      else if (newDateChoice === "backlog") scheduledDate = null;
      else scheduledDate = customDate || todayKey;
    } else {
      if (horizon === "backlog") scheduledDate = null;
      else if (horizon === "week") scheduledDate = tomorrowKey;
      else scheduledDate = todayKey;
    }

    setNewTitle("");
    setNewNotes("");
    await onAction(
      {
        action: "create_task",
        title: clean,
        notes: newNotes.trim(),
        domain: newProjectId ? "work" : "personal",
        projectId: newProjectId ? Number(newProjectId) : null,
        linkedNoteId: newLinkedNoteId ? Number(newLinkedNoteId) : null,
        scheduledDate,
        scheduledTime: showDetails && newTime ? newTime : null,
        estimateMinutes: showDetails && newMinutes ? Number(newMinutes) : 20,
        energy: showDetails ? newEnergy : "steady",
        isTopFocus: newTopFocus,
      },
      "Задача добавлена в планер.",
    );
  };

  const todayTopFocus = visibleTasks.filter((t) => t.isTopFocus);
  const todayFlow = visibleTasks.filter((t) => !t.isTopFocus);

  const renderTaskRow = (task: TaskDto) => {
    const proj = task.projectId ? projectMap.get(task.projectId) : null;
    const note = task.linkedNoteId ? noteMap.get(task.linkedNoteId) : null;
    const isDone = task.status === "done";

    return (
      <article
        key={task.id}
        className="uklad-raised p-4 transition"
        style={{
          border:
            inspectId === task.id
              ? "2px solid var(--accent)"
              : "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={() =>
              void onAction(
                { action: "toggle_task_done", id: task.id },
                isDone ? "Задача возвращена в работу." : "Шаг засчитан!",
              )
            }
            aria-label={isDone ? "Вернуть в работу" : "Отметить выполненной"}
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition"
            style={{
              borderColor: isDone ? "var(--accent)" : "var(--border-strong)",
              backgroundColor: isDone ? "var(--accent)" : "transparent",
              color: "var(--accent-fg)",
            }}
          >
            {isDone && <Check className="h-4 w-4" />}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => setInspectId(task.id)}
                className={`text-left text-[16px] font-semibold leading-snug hover:underline ${
                  isDone ? "line-through opacity-60" : ""
                }`}
              >
                {task.title}
              </button>

              {!isDone && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        { action: "toggle_task_top_focus", id: task.id },
                        task.isTopFocus
                          ? "Убрано из Топ-3 дня."
                          : "Добавлено в Главный фокус дня!",
                      )
                    }
                    title="Отметить как главный шаг дня (Топ-3)"
                    className="uklad-btn-secondary p-1.5"
                    style={{
                      color: task.isTopFocus ? "var(--warm-ink)" : undefined,
                    }}
                  >
                    <Star
                      className={`h-4 w-4 ${task.isTopFocus ? "fill-current" : ""}`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onStartFocus(task.id, task.title, task.estimateMinutes || 25)
                    }
                    className="uklad-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{task.estimateMinutes || 25}м</span>
                  </button>
                </div>
              )}
            </div>

            {task.notes && (
              <p
                className="mt-1 line-clamp-2 text-sm leading-relaxed"
                style={{ color: "var(--ink-secondary)" }}
              >
                {task.notes}
              </p>
            )}

            {/* Clean Max-3 Metadata Badges */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              {proj && (
                <button
                  type="button"
                  onClick={() => onOpenProject(proj.id)}
                  className="uklad-badge-accent inline-flex items-center gap-1.5 px-2.5 py-1 font-medium"
                >
                  <Briefcase className="h-3 w-3" />
                  <span>{proj.title}</span>
                </button>
              )}

              {note && (
                <button
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="uklad-badge inline-flex items-center gap-1.5 px-2.5 py-1 font-medium"
                >
                  <BrainCircuit className="h-3 w-3" />
                  <span>Заметка: {note.title}</span>
                </button>
              )}

              <span
                className="inline-flex items-center gap-1"
                style={{ color: "var(--ink-muted)" }}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatRuDate(task.scheduledDate, todayKey)}
                {task.scheduledTime ? ` в ${task.scheduledTime}` : ""} ·{" "}
                {ENERGY_META[task.energy].label}
              </span>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      {/* Header + Clear 3-Step Flow */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--accent-ink)" }}
            >
              Ритм действий без перегруза
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Планер
            </h1>
          </div>

          {counts.overdue > 0 && (
            <button
              type="button"
              onClick={() =>
                void onAction(
                  { action: "move_overdue_to_today" },
                  "Все просроченные задачи спокойно перенесены на сегодня.",
                )
              }
              className="uklad-badge-warm inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Перенести просроченное ({counts.overdue}) на сегодня</span>
            </button>
          )}
        </div>

        {/* Visual Sequence Guide */}
        <div
          className="flex flex-wrap items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-medium"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            color: "var(--ink-secondary)",
          }}
        >
          <span>
            <strong style={{ color: "var(--accent-ink)" }}>1.</strong> Запишите шаг в 1 строку (время не обязательно)
          </span>
          <span>→</span>
          <span>
            <strong style={{ color: "var(--accent-ink)" }}>2.</strong> Отметьте ★ максимум 3 главных на сегодня
          </span>
          <span>→</span>
          <span>
            <strong style={{ color: "var(--accent-ink)" }}>3.</strong> При усталости включите фильтр «Лёгкий шаг»
          </span>
        </div>
      </header>

      {/* Low-Friction 1-Line Task Composer */}
      <form onSubmit={handleAddTask} className="uklad-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Какой конкретный шаг нужно сделать? (нажмите Enter — сохранится сразу)"
            className="uklad-input flex-1 px-4 py-3 text-[15px]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>{showDetails ? "Скрыть детали" : "Уточнить"}</span>
            </button>
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="uklad-btn-primary inline-flex items-center gap-1.5 px-5 py-3 text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить</span>
            </button>
          </div>
        </div>

        {showDetails && (
          <div
            className="space-y-3 pt-3"
            style={{ borderTop: "1px solid var(--border-subtle)" }}
          >
            <textarea
              rows={2}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Контекст, ссылка или с чего начать (необязательно)"
              className="uklad-input w-full px-3.5 py-2 text-sm"
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium">Когда делать</label>
                <select
                  value={newDateChoice}
                  onChange={(e) =>
                    setNewDateChoice(
                      e.target.value as "today" | "tomorrow" | "backlog" | "custom",
                    )
                  }
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="today">Сегодня</option>
                  <option value="tomorrow">Завтра</option>
                  <option value="backlog">Без даты (в бэклог)</option>
                  <option value="custom">Выбрать дату…</option>
                </select>
              </div>

              {newDateChoice === "custom" && (
                <div>
                  <label className="mb-1 block text-xs font-medium">Дата</label>
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="uklad-input w-full px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Время (необязательно)
                </label>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Уровень энергии</label>
                <select
                  value={newEnergy}
                  onChange={(e) => setNewEnergy(e.target.value as TaskEnergy)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="deep">Глубокий фокус</option>
                  <option value="steady">Ровный темп</option>
                  <option value="light">Лёгкий шаг (мало сил)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Длительность</label>
                <select
                  value={newMinutes}
                  onChange={(e) => setNewMinutes(e.target.value)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="10">10 минут</option>
                  <option value="15">15 минут</option>
                  <option value="25">25 минут</option>
                  <option value="45">45 минут</option>
                  <option value="60">60 минут</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Рабочий проект</label>
                <select
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="">Без проекта</option>
                  {snapshot.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Опора во Втором мозге
                </label>
                <select
                  value={newLinkedNoteId}
                  onChange={(e) => setNewLinkedNoteId(e.target.value)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="">Без заметки</option>
                  {snapshot.notes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={newTopFocus}
                    onChange={(e) => setNewTopFocus(e.target.checked)}
                  />
                  <span>В Топ-3 главных шага дня</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Horizon Tabs + Energy Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "today", label: `Сегодня (${counts.today})` },
              { id: "week", label: `7 дней (${counts.week})` },
              { id: "backlog", label: `Бэклог без даты (${counts.backlog})` },
              { id: "overdue", label: `Просрочено (${counts.overdue})` },
              { id: "done", label: `Готово (${counts.done})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHorizon(tab.id)}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold transition"
              style={{
                backgroundColor:
                  horizon === tab.id ? "var(--accent)" : "var(--bg-surface)",
                color:
                  horizon === tab.id ? "var(--accent-fg)" : "var(--ink-secondary)",
                border:
                  horizon === tab.id
                    ? "1px solid var(--accent)"
                    : "1px solid var(--border-subtle)",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span style={{ color: "var(--ink-muted)" }}>По силам:</span>
          {(
            [
              { id: "all", label: "Все" },
              { id: "deep", label: "Глубокий" },
              { id: "steady", label: "Ровный" },
              { id: "light", label: "Лёгкий шаг" },
            ] as const
          ).map((ef) => (
            <button
              key={ef.id}
              type="button"
              onClick={() => setEnergyFilter(ef.id)}
              className="rounded-lg px-2.5 py-1.5 font-medium transition"
              style={{
                backgroundColor:
                  energyFilter === ef.id ? "var(--accent-soft)" : "var(--bg-surface)",
                color:
                  energyFilter === ef.id ? "var(--accent-ink)" : "var(--ink-secondary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {ef.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content + Inspector Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          {horizon === "today" ? (
            <>
              <section className="space-y-2.5">
                <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: "var(--accent-ink)" }}>
                  Главный фокус дня ({todayTopFocus.length}/3)
                </h2>
                {todayTopFocus.length > 0 ? (
                  todayTopFocus.map(renderTaskRow)
                ) : (
                  <div className="uklad-card p-5 text-sm" style={{ color: "var(--ink-secondary)" }}>
                    Нажмите ★ на любой задаче ниже, чтобы поднять её в Главный фокус дня.
                  </div>
                )}
              </section>

              <section className="space-y-2.5">
                <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
                  Остальные шаги на сегодня ({todayFlow.length})
                </h2>
                {todayFlow.length > 0 ? (
                  todayFlow.map(renderTaskRow)
                ) : (
                  <div className="uklad-card p-5 text-sm" style={{ color: "var(--ink-secondary)" }}>
                    Второстепенных задач в этом фильтре нет.
                  </div>
                )}
              </section>
            </>
          ) : visibleTasks.length > 0 ? (
            <div className="space-y-2.5">{visibleTasks.map(renderTaskRow)}</div>
          ) : (
            <div className="uklad-card p-8 text-center">
              <h3 className="text-base font-bold">В этом списке пусто</h3>
              <p className="mt-1 text-sm" style={{ color: "var(--ink-secondary)" }}>
                Задач для выбранного горизонта и уровня энергии сейчас нет.
              </p>
            </div>
          )}
        </div>

        {/* Right Side: Task Inspector OR Quick Focus Starter */}
        <aside className="space-y-4">
          {inspectedTask ? (
            <section className="uklad-card space-y-3.5 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--accent-ink)" }}>
                  Карточка задачи
                </div>
                <button
                  type="button"
                  onClick={() => setInspectId(null)}
                  className="uklad-btn-secondary p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input
                value={inspectedTask.title}
                onChange={(e) =>
                  void onAction({
                    action: "update_task",
                    id: inspectedTask.id,
                    title: e.target.value,
                  })
                }
                className="uklad-input w-full px-3 py-2 text-sm font-semibold"
              />

              <div>
                <label className="mb-1 block text-xs font-medium">Контекст / заметка</label>
                <textarea
                  rows={3}
                  value={inspectedTask.notes}
                  onChange={(e) =>
                    void onAction({
                      action: "update_task",
                      id: inspectedTask.id,
                      notes: e.target.value,
                    })
                  }
                  placeholder="Подробности шага…"
                  className="uklad-input w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">Статус</label>
                  <select
                    value={inspectedTask.status}
                    onChange={(e) =>
                      void onAction({
                        action: "update_task",
                        id: inspectedTask.id,
                        status: e.target.value as TaskStatus,
                      })
                    }
                    className="uklad-input w-full px-2.5 py-1.5 text-xs"
                  >
                    {Object.entries(TASK_STATUS_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">Энергия</label>
                  <select
                    value={inspectedTask.energy}
                    onChange={(e) =>
                      void onAction({
                        action: "update_task",
                        id: inspectedTask.id,
                        energy: e.target.value as TaskEnergy,
                      })
                    }
                    className="uklad-input w-full px-2.5 py-1.5 text-xs"
                  >
                    <option value="deep">Глубокий фокус</option>
                    <option value="steady">Ровный темп</option>
                    <option value="light">Лёгкий шаг</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Дата выполнения</label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={inspectedTask.scheduledDate || ""}
                    onChange={(e) =>
                      void onAction({
                        action: "update_task",
                        id: inspectedTask.id,
                        scheduledDate: e.target.value || null,
                      })
                    }
                    className="uklad-input flex-1 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        {
                          action: "update_task",
                          id: inspectedTask.id,
                          scheduledDate: null,
                          isTopFocus: false,
                        },
                        "Убрано в бэклог без даты.",
                      )
                    }
                    className="uklad-btn-secondary px-2.5 py-1.5 text-xs"
                  >
                    Без даты
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">Рабочий проект</label>
                <select
                  value={inspectedTask.projectId ?? ""}
                  onChange={(e) =>
                    void onAction({
                      action: "update_task",
                      id: inspectedTask.id,
                      projectId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="uklad-input w-full px-3 py-1.5 text-xs"
                >
                  <option value="">Без привязки к проекту</option>
                  {snapshot.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium">
                  Связанная заметка Второго мозга
                </label>
                <select
                  value={inspectedTask.linkedNoteId ?? ""}
                  onChange={(e) =>
                    void onAction({
                      action: "update_task",
                      id: inspectedTask.id,
                      linkedNoteId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="uklad-input w-full px-3 py-1.5 text-xs"
                >
                  <option value="">Без заметки</option>
                  {snapshot.notes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                <button
                  type="button"
                  onClick={() => {
                    const id = inspectedTask.id;
                    setInspectId(null);
                    void onAction(
                      { action: "delete_task", id },
                      "Задача удалена из планера.",
                    );
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: "var(--danger-ink)" }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Удалить</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onStartFocus(
                      inspectedTask.id,
                      inspectedTask.title,
                      inspectedTask.estimateMinutes || 25,
                    )
                  }
                  className="uklad-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>В фокус</span>
                </button>
              </div>
            </section>
          ) : (
            <section className="uklad-card space-y-3 p-5">
              <h3 className="text-base font-bold">Быстрый старт фокуса</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--ink-secondary)" }}>
                Тяжело начать большую задачу? Включите спокойный таймер на 15 или 25 минут — таймер останется виден в меню слева, даже если вы перейдёте к заметкам или проекту.
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1">
                {[15, 25, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() =>
                      onStartFocus(
                        todayTopFocus[0]?.id ?? visibleTasks[0]?.id ?? null,
                        todayTopFocus[0]?.title ??
                          visibleTasks[0]?.title ??
                          "Спокойная фокус-сессия",
                        mins,
                      )
                    }
                    className="uklad-btn-secondary py-2.5 text-xs font-bold"
                  >
                    ▶ {mins} мин
                  </button>
                ))}
              </div>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Нажмите на заголовок любой задачи слева, чтобы изменить её проект, дату, уровень энергии или привязать заметку Второго мозга.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
