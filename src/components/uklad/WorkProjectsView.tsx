"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  BrainCircuit,
  Calendar,
  Check,
  CheckCircle2,
  Columns3,
  ListTodo,
  Pencil,
  Play,
  Plus,
  Star,
  Target,
  Trash2,
  X,
} from "lucide-react";
import {
  computeProjectProgress,
  ENERGY_META,
  formatRuDate,
  getAccentDotColor,
  PROJECT_PRIORITY_META,
  PROJECT_STATUS_META,
  TASK_STATUS_META,
} from "@/lib/uklad-helpers";
import type {
  ProjectAccent,
  ProjectPriority,
  ProjectStatus,
  TaskEnergy,
  TaskStatus,
  UkladSnapshot,
} from "@/lib/uklad-types";

interface WorkProjectsViewProps {
  snapshot: UkladSnapshot;
  selectedProjectId: number | null;
  onSelectProject: (id: number) => void;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
  onOpenNote: (noteId: number) => void;
  onStartFocus: (taskId: number | null, title: string, minutes: number) => void;
}

export function WorkProjectsView({
  snapshot,
  selectedProjectId,
  onSelectProject,
  onAction,
  onOpenNote,
  onStartFocus,
}: WorkProjectsViewProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | ProjectStatus>("all");
  const [taskViewMode, setTaskViewMode] = useState<"board" | "list">("board");
  const [showNewModal, setShowNewModal] = useState(false);

  // Project inline editing states
  const [editingSpec, setEditingSpec] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editArea, setEditArea] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editOutcome, setEditOutcome] = useState("");
  const [editDeadline, setEditDeadline] = useState("");

  // Context Anchor state
  const [anchorDraft, setAnchorDraft] = useState("");
  const [anchorDirty, setAnchorDirty] = useState(false);

  // New milestone / task / note inside active project
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskEnergy, setNewTaskEnergy] = useState<TaskEnergy>("steady");
  const [newTaskMinutes, setNewTaskMinutes] = useState("25");
  const [newTaskForToday, setNewTaskForToday] = useState(true);
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocContent, setNewDocContent] = useState("");
  const [showAddDoc, setShowAddDoc] = useState(false);

  // New project modal form
  const [npTitle, setNpTitle] = useState("");
  const [npArea, setNpArea] = useState("Продукт · Работа");
  const [npSummary, setNpSummary] = useState("");
  const [npOutcome, setNpOutcome] = useState("");
  const [npDeadline, setNpDeadline] = useState("");
  const [npPriority, setNpPriority] = useState<ProjectPriority>("high");
  const [npAccent, setNpAccent] = useState<ProjectAccent>("emerald");
  const [npMilestones, setNpMilestones] = useState("");

  const filteredProjects = useMemo(() => {
    if (statusFilter === "all") return snapshot.projects;
    return snapshot.projects.filter((p) => p.status === statusFilter);
  }, [snapshot.projects, statusFilter]);

  const activeProject = useMemo(() => {
    const found = snapshot.projects.find((p) => p.id === selectedProjectId);
    return found || filteredProjects[0] || snapshot.projects[0] || null;
  }, [snapshot.projects, selectedProjectId, filteredProjects]);

  useEffect(() => {
    if (activeProject) {
      setAnchorDraft(activeProject.nextStepHint);
      setAnchorDirty(false);
      setEditingSpec(false);
    }
  }, [activeProject?.id, activeProject?.nextStepHint]);

  const projectMilestones = useMemo(
    () =>
      activeProject
        ? snapshot.milestones.filter((m) => m.projectId === activeProject.id)
        : [],
    [snapshot.milestones, activeProject],
  );

  const projectTasks = useMemo(
    () =>
      activeProject
        ? snapshot.tasks.filter((t) => t.projectId === activeProject.id)
        : [],
    [snapshot.tasks, activeProject],
  );

  const projectNotes = useMemo(
    () =>
      activeProject
        ? snapshot.notes.filter((n) => n.projectId === activeProject.id)
        : [],
    [snapshot.notes, activeProject],
  );

  const beginEditSpec = () => {
    if (!activeProject) return;
    setEditTitle(activeProject.title);
    setEditArea(activeProject.areaLabel);
    setEditSummary(activeProject.summary);
    setEditOutcome(activeProject.outcome);
    setEditDeadline(activeProject.deadline || "");
    setEditingSpec(true);
  };

  const saveSpec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !editTitle.trim()) return;
    await onAction(
      {
        action: "update_project",
        id: activeProject.id,
        title: editTitle.trim(),
        areaLabel: editArea.trim(),
        summary: editSummary.trim(),
        outcome: editOutcome.trim(),
        deadline: editDeadline || null,
      },
      "Описание проекта обновлено.",
    );
    setEditingSpec(false);
  };

  const saveAnchor = async () => {
    if (!activeProject) return;
    await onAction(
      {
        action: "update_project",
        id: activeProject.id,
        nextStepHint: anchorDraft,
      },
      "Якорь контекста сохранён — завтра вы легко вернётесь к работе.",
    );
    setAnchorDirty(false);
  };

  const submitMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newMilestoneTitle.trim()) return;
    const title = newMilestoneTitle.trim();
    setNewMilestoneTitle("");
    await onAction(
      {
        action: "add_milestone",
        projectId: activeProject.id,
        title,
      },
      "Этап добавлен в проект.",
    );
  };

  const submitProjectTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newTaskTitle.trim()) return;
    const title = newTaskTitle.trim();
    setNewTaskTitle("");
    await onAction(
      {
        action: "create_task",
        title,
        domain: "work",
        projectId: activeProject.id,
        scheduledDate: newTaskForToday ? snapshot.todayKey : null,
        estimateMinutes: Number(newTaskMinutes) || 25,
        energy: newTaskEnergy,
        status: "todo",
      },
      newTaskForToday
        ? "Задача добавлена в проект и поставлена на сегодня."
        : "Задача добавлена в бэклог проекта.",
    );
  };

  const submitProjectNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newDocTitle.trim()) return;
    await onAction(
      {
        action: "create_note",
        title: newDocTitle.trim(),
        kind: "work_doc",
        summary: `Рабочая заметка проекта «${activeProject.title}»`,
        content: newDocContent.trim() || newDocTitle.trim(),
        projectId: activeProject.id,
        tags: ["работа", "проект"],
      },
      "Заметка привязана к проекту и сохранена во Второй мозг.",
    );
    setNewDocTitle("");
    setNewDocContent("");
    setShowAddDoc(false);
  };

  const submitNewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!npTitle.trim()) return;
    const initialMilestones = npMilestones
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    await onAction(
      {
        action: "create_project",
        title: npTitle.trim(),
        areaLabel: npArea.trim() || "Работа",
        summary: npSummary.trim() || "Описание рабочего направления",
        outcome: npOutcome.trim(),
        deadline: npDeadline || null,
        priority: npPriority,
        accent: npAccent,
        status: "active",
        initialMilestones,
      },
      "Новый рабочий проект создан!",
    );
    setNpTitle("");
    setNpSummary("");
    setNpOutcome("");
    setNpDeadline("");
    setNpMilestones("");
    setShowNewModal(false);
  };

  const workOpenCount = snapshot.tasks.filter(
    (t) => t.domain === "work" && t.status !== "done",
  ).length;
  const workInProgressCount = snapshot.tasks.filter(
    (t) => t.domain === "work" && t.status === "in_progress",
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      {/* Header & Top Bar */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-ink)" }}
          >
            Проекты · Исполнение · Рабочие задачи
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Работа и проекты
          </h1>
          <p className="mt-1 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
            У каждого проекта есть понятный образ результата, этапы, доска задач и «якорь контекста», чтобы не держать детали в голове.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="uklad-badge px-3 py-1.5 text-xs font-medium">
            В работе сейчас: <strong>{workInProgressCount}</strong> · Открыто задач:{" "}
            <strong>{workOpenCount}</strong>
          </span>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="uklad-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Новый проект</span>
          </button>
        </div>
      </header>

      {/* Portfolio Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "all", label: `Все (${snapshot.projects.length})` },
            { id: "active", label: "В фокусе" },
            { id: "planning", label: "Планирование" },
            { id: "paused", label: "На паузе" },
            { id: "completed", label: "Завершённые" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className="rounded-xl px-3.5 py-1.5 text-xs font-semibold transition"
            style={{
              backgroundColor:
                statusFilter === tab.id ? "var(--accent)" : "var(--bg-surface)",
              color:
                statusFilter === tab.id ? "var(--accent-fg)" : "var(--ink-secondary)",
              border:
                statusFilter === tab.id
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border-subtle)",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Master-Detail Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[330px_minmax(0,1fr)]">
        {/* LEFT: Project List */}
        <aside className="space-y-3">
          {filteredProjects.map((proj) => {
            const prog = computeProjectProgress(
              proj.id,
              snapshot.milestones,
              snapshot.tasks,
            );
            const selected = activeProject?.id === proj.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => onSelectProject(proj.id)}
                className="block w-full rounded-2xl p-4 text-left transition"
                style={{
                  backgroundColor: selected ? "var(--bg-raised)" : "var(--bg-surface)",
                  border: selected
                    ? "2px solid var(--accent)"
                    : "1px solid var(--border-subtle)",
                }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="truncate font-medium"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {proj.areaLabel}
                  </span>
                  <span className="uklad-badge shrink-0 px-2 py-0.5 font-semibold">
                    {PROJECT_STATUS_META[proj.status].label}
                  </span>
                </div>

                <div className="mt-1.5 flex items-start gap-2">
                  <span
                    className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: getAccentDotColor(proj.accent) }}
                  />
                  <h2 className="text-[16px] font-bold leading-snug">{proj.title}</h2>
                </div>

                <p
                  className="mt-1.5 line-clamp-2 text-xs leading-relaxed"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {proj.summary}
                </p>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span style={{ color: "var(--ink-muted)" }}>
                      Задач: {prog.doneTasks}/{prog.totalTasks} · Вех:{" "}
                      {prog.doneMilestones}/{prog.totalMilestones}
                    </span>
                    <strong style={{ color: "var(--accent-ink)" }}>{prog.pct}%</strong>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full"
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
                </div>

                {proj.deadline && (
                  <div
                    className="mt-2.5 flex items-center gap-1.5 text-xs"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Ориентир срока: {formatRuDate(proj.deadline, snapshot.todayKey)}</span>
                  </div>
                )}
              </button>
            );
          })}
        </aside>

        {/* RIGHT: Active Project Execution Workspace */}
        {activeProject ? (
          <div className="space-y-6">
            {/* 1. Project Overview & Outcome Spec */}
            <section className="uklad-card p-5 sm:p-6">
              {editingSpec ? (
                <form onSubmit={saveSpec} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">Редактирование паспорта проекта</h3>
                    <button
                      type="button"
                      onClick={() => setEditingSpec(false)}
                      className="uklad-btn-secondary p-1.5"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium">Название проекта</label>
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="uklad-input w-full px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium">Направление / Роль</label>
                      <input
                        value={editArea}
                        onChange={(e) => setEditArea(e.target.value)}
                        className="uklad-input w-full px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Суть и описание проекта (зачем делаем)
                    </label>
                    <textarea
                      rows={2}
                      value={editSummary}
                      onChange={(e) => setEditSummary(e.target.value)}
                      className="uklad-input w-full px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      Образ готового результата (когда проект считается завершённым)
                    </label>
                    <textarea
                      rows={2}
                      value={editOutcome}
                      onChange={(e) => setEditOutcome(e.target.value)}
                      className="uklad-input w-full px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <label className="mr-2 text-xs font-medium">Целевая дата:</label>
                      <input
                        type="date"
                        value={editDeadline}
                        onChange={(e) => setEditDeadline(e.target.value)}
                        className="uklad-input px-3 py-1.5 text-sm"
                      />
                    </div>
                    <button type="submit" className="uklad-btn-primary px-4 py-2 text-sm">
                      Сохранить описание
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="uklad-badge-accent px-2.5 py-1 font-semibold">
                          {activeProject.areaLabel}
                        </span>
                        <span className="uklad-badge px-2.5 py-1">
                          {PROJECT_PRIORITY_META[activeProject.priority].label}
                        </span>
                        {activeProject.deadline && (
                          <span className="uklad-badge px-2.5 py-1">
                            Срок: {formatRuDate(activeProject.deadline, snapshot.todayKey)}
                          </span>
                        )}
                      </div>
                      <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                        {activeProject.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={activeProject.status}
                        onChange={(e) =>
                          void onAction(
                            {
                              action: "update_project",
                              id: activeProject.id,
                              status: e.target.value,
                            },
                            "Статус проекта изменён.",
                          )
                        }
                        aria-label="Статус проекта"
                        className="uklad-input px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="active">В фокусе</option>
                        <option value="planning">Планирование</option>
                        <option value="paused">На паузе</option>
                        <option value="completed">Завершён</option>
                      </select>

                      <button
                        type="button"
                        onClick={beginEditSpec}
                        className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Изменить</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void onAction(
                            { action: "delete_project", id: activeProject.id },
                            "Проект удалён (задачи сохранены без привязки).",
                          )
                        }
                        title="Удалить проект"
                        className="uklad-btn-secondary p-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Description + Outcome Side-by-Side */}
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="uklad-raised p-4">
                      <div
                        className="text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        Описание и смысл
                      </div>
                      <p className="mt-1.5 text-[15px] leading-relaxed">
                        {activeProject.summary}
                      </p>
                    </div>

                    <div className="uklad-raised p-4">
                      <div
                        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                        style={{ color: "var(--accent-ink)" }}
                      >
                        <Target className="h-3.5 w-3.5" />
                        <span>Образ результата (Definition of Done)</span>
                      </div>
                      <p className="mt-1.5 text-[15px] leading-relaxed">
                        {activeProject.outcome ||
                          "Опишите конкретный критерий завершения, чтобы проект не тянулся бесконечно."}
                      </p>
                    </div>
                  </div>

                  {/* Context Anchor Box */}
                  <div
                    className="mt-4 rounded-2xl p-4"
                    style={{
                      backgroundColor: "var(--warm-soft)",
                      border: "1px solid var(--warm-border)",
                    }}
                  >
                    <div
                      className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider"
                      style={{ color: "var(--warm-ink)" }}
                    >
                      <span className="flex items-center gap-1.5">
                        <Anchor className="h-3.5 w-3.5" />
                        <span>Якорь возврата в контекст (на чём остановился / следующий шаг)</span>
                      </span>
                      {anchorDirty && (
                        <button
                          type="button"
                          onClick={() => void saveAnchor()}
                          className="uklad-btn-primary px-3 py-1 text-xs"
                        >
                          Сохранить якорь
                        </button>
                      )}
                    </div>
                    <input
                      value={anchorDraft}
                      onChange={(e) => {
                        setAnchorDraft(e.target.value);
                        setAnchorDirty(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void saveAnchor();
                      }}
                      placeholder="Запишите 1 фразу перед уходом: с какого файла, звонка или проверки начать в следующий раз…"
                      className="mt-2 w-full bg-transparent text-[15px] font-medium focus:outline-none"
                      style={{ color: "var(--ink-primary)" }}
                    />
                  </div>
                </>
              )}
            </section>

            {/* 2. Milestones (Project Execution Stages) */}
            <section className="uklad-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">
                    Этапы выполнения проекта (
                    {projectMilestones.filter((m) => m.done).length}/
                    {projectMilestones.length})
                  </h3>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Крупные вехи маршрута от старта до готового результата
                  </p>
                </div>
              </div>

              <div className="mt-3.5 space-y-2">
                {projectMilestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="uklad-raised flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void onAction({ action: "toggle_milestone", id: ms.id })
                      }
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2"
                        style={{
                          borderColor: ms.done
                            ? "var(--accent)"
                            : "var(--border-strong)",
                          backgroundColor: ms.done ? "var(--accent)" : "transparent",
                          color: "var(--accent-fg)",
                        }}
                      >
                        {ms.done && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={`text-[15px] ${
                          ms.done ? "line-through opacity-65" : "font-medium"
                        }`}
                      >
                        {ms.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void onAction({ action: "delete_milestone", id: ms.id })
                      }
                      className="p-1 opacity-50 hover:opacity-100"
                      title="Удалить этап"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={submitMilestone} className="mt-3 flex gap-2">
                <input
                  value={newMilestoneTitle}
                  onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  placeholder="Добавить крупный этап или веху…"
                  className="uklad-input flex-1 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={!newMilestoneTitle.trim()}
                  className="uklad-btn-secondary px-3.5 py-2 text-xs font-semibold"
                >
                  + Этап
                </button>
              </form>
            </section>

            {/* 3. Project Tasks & Execution Board */}
            <section className="uklad-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold">
                    Дела и задачи проекта ({projectTasks.length})
                  </h3>
                  <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    Дробные шаги до 15–45 минут. Любую задачу можно вынести в Топ-3 на сегодня.
                  </p>
                </div>

                <div
                  className="flex items-center gap-1 rounded-xl p-1"
                  style={{ backgroundColor: "var(--bg-subtle)" }}
                >
                  <button
                    type="button"
                    onClick={() => setTaskViewMode("board")}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor:
                        taskViewMode === "board" ? "var(--bg-raised)" : "transparent",
                    }}
                  >
                    <Columns3 className="h-3.5 w-3.5" />
                    <span>Доска</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaskViewMode("list")}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor:
                        taskViewMode === "list" ? "var(--bg-raised)" : "transparent",
                    }}
                  >
                    <ListTodo className="h-3.5 w-3.5" />
                    <span>Список</span>
                  </button>
                </div>
              </div>

              {/* Add Task Inside Project */}
              <form
                onSubmit={submitProjectTask}
                className="uklad-raised mt-4 flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center"
              >
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Новый конкретный шаг по проекту…"
                  className="uklad-input flex-1 px-3.5 py-2 text-sm"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newTaskEnergy}
                    onChange={(e) => setNewTaskEnergy(e.target.value as TaskEnergy)}
                    className="uklad-input px-2.5 py-2 text-xs"
                  >
                    <option value="deep">Глубокий фокус</option>
                    <option value="steady">Ровный темп</option>
                    <option value="light">Лёгкий шаг</option>
                  </select>
                  <select
                    value={newTaskMinutes}
                    onChange={(e) => setNewTaskMinutes(e.target.value)}
                    className="uklad-input px-2.5 py-2 text-xs"
                  >
                    <option value="15">15 мин</option>
                    <option value="25">25 мин</option>
                    <option value="45">45 мин</option>
                    <option value="60">60 мин</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={newTaskForToday}
                      onChange={(e) => setNewTaskForToday(e.target.checked)}
                    />
                    <span>На сегодня</span>
                  </label>
                  <button
                    type="submit"
                    disabled={!newTaskTitle.trim()}
                    className="uklad-btn-primary px-4 py-2 text-xs"
                  >
                    Добавить
                  </button>
                </div>
              </form>

              {taskViewMode === "board" ? (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
                  {(["todo", "in_progress", "waiting", "done"] as TaskStatus[]).map(
                    (colStatus) => {
                      const colTasks = projectTasks.filter(
                        (t) => t.status === colStatus,
                      );
                      return (
                        <div
                          key={colStatus}
                          className="rounded-2xl p-3"
                          style={{ backgroundColor: "var(--bg-subtle)" }}
                        >
                          <div className="mb-2.5 flex items-center justify-between px-1 text-xs font-bold">
                            <span>{TASK_STATUS_META[colStatus].label}</span>
                            <span className="uklad-badge px-2 py-0.5 tabular-nums">
                              {colTasks.length}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {colTasks.map((task) => (
                              <div key={task.id} className="uklad-raised p-3">
                                <div className="text-sm font-semibold leading-snug">
                                  {task.title}
                                </div>
                                <div
                                  className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs"
                                  style={{ color: "var(--ink-muted)" }}
                                >
                                  <span>{ENERGY_META[task.energy].short}</span>
                                  {task.estimateMinutes && (
                                    <span>· {task.estimateMinutes}м</span>
                                  )}
                                  {task.scheduledDate && (
                                    <span>
                                      ·{" "}
                                      {formatRuDate(
                                        task.scheduledDate,
                                        snapshot.todayKey,
                                      )}
                                    </span>
                                  )}
                                </div>

                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                                  <select
                                    value={task.status}
                                    onChange={(e) =>
                                      void onAction(
                                        {
                                          action: "update_task",
                                          id: task.id,
                                          status: e.target.value,
                                        },
                                        "Статус задачи обновлён.",
                                      )
                                    }
                                    aria-label="Статус задачи"
                                    className="uklad-input px-2 py-1 text-[11px] font-medium"
                                  >
                                    <option value="todo">К выполнению</option>
                                    <option value="in_progress">В работе</option>
                                    <option value="waiting">Ждёт / ревью</option>
                                    <option value="done">Готово ✓</option>
                                  </select>

                                  <div className="flex items-center gap-1">
                                    {task.status !== "done" && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void onAction(
                                              {
                                                action: "toggle_task_top_focus",
                                                id: task.id,
                                              },
                                              task.isTopFocus
                                                ? "Убрано из Главного фокуса."
                                                : "Вынесено в Топ-3 на сегодня!",
                                            )
                                          }
                                          title="В Главные 3 шага сегодня"
                                          className="uklad-btn-secondary p-1"
                                          style={{
                                            color: task.isTopFocus
                                              ? "var(--warm-ink)"
                                              : undefined,
                                          }}
                                        >
                                          <Star
                                            className={`h-3.5 w-3.5 ${
                                              task.isTopFocus ? "fill-current" : ""
                                            }`}
                                          />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onStartFocus(
                                              task.id,
                                              task.title,
                                              task.estimateMinutes || 25,
                                            )
                                          }
                                          title="Запустить фокус-сессию"
                                          className="uklad-btn-secondary p-1"
                                        >
                                          <Play className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {projectTasks.map((task) => (
                    <div
                      key={task.id}
                      className="uklad-raised flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            void onAction({ action: "toggle_task_done", id: task.id })
                          }
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2"
                          style={{
                            borderColor:
                              task.status === "done"
                                ? "var(--accent)"
                                : "var(--border-strong)",
                            backgroundColor:
                              task.status === "done" ? "var(--accent)" : "transparent",
                            color: "var(--accent-fg)",
                          }}
                        >
                          {task.status === "done" && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <div
                            className={`text-[15px] font-medium ${
                              task.status === "done" ? "line-through opacity-60" : ""
                            }`}
                          >
                            {task.title}
                          </div>
                          <div
                            className="text-xs"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {TASK_STATUS_META[task.status].label} ·{" "}
                            {ENERGY_META[task.energy].label} ·{" "}
                            {formatRuDate(task.scheduledDate, snapshot.todayKey)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void onAction({ action: "delete_task", id: task.id })
                        }
                        className="uklad-btn-secondary p-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 4. Linked Second Brain Notes & Work Docs */}
            <section className="uklad-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BrainCircuit
                    className="h-4 w-4"
                    style={{ color: "var(--accent-ink)" }}
                  />
                  <h3 className="text-base font-bold">
                    База знаний проекта ({projectNotes.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddDoc((v) => !v)}
                  className="uklad-btn-secondary px-3 py-1.5 text-xs font-semibold"
                >
                  {showAddDoc ? "Отмена" : "+ Добавить заметку / чек-лист"}
                </button>
              </div>

              {showAddDoc && (
                <form onSubmit={submitProjectNote} className="uklad-raised mt-3 space-y-2.5 p-4">
                  <input
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    placeholder="Название документа, решения или чек-листа…"
                    className="uklad-input w-full px-3.5 py-2 text-sm"
                  />
                  <textarea
                    rows={3}
                    value={newDocContent}
                    onChange={(e) => setNewDocContent(e.target.value)}
                    placeholder="Договорённости, ссылки, критерии проверки…"
                    className="uklad-input w-full px-3.5 py-2 text-sm"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!newDocTitle.trim()}
                      className="uklad-btn-primary px-4 py-2 text-xs"
                    >
                      Сохранить в проект и Второй мозг
                    </button>
                  </div>
                </form>
              )}

              {projectNotes.length > 0 ? (
                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {projectNotes.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => onOpenNote(note.id)}
                      className="uklad-raised p-4 text-left transition hover:opacity-90"
                    >
                      <div className="text-sm font-bold">{note.title}</div>
                      <p
                        className="mt-1 line-clamp-2 text-xs leading-relaxed"
                        style={{ color: "var(--ink-secondary)" }}
                      >
                        {note.summary || note.content}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <p
                  className="mt-3 text-sm"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  К этому проекту пока не привязаны рабочие заметки или чек-листы.
                </p>
              )}
            </section>
          </div>
        ) : (
          <div className="uklad-card flex flex-col items-center justify-center p-12 text-center">
            <CheckCircle2 className="h-10 w-10" style={{ color: "var(--accent-ink)" }} />
            <h2 className="mt-3 text-lg font-bold">Проекты в этом фильтре не найдены</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--ink-secondary)" }}>
              Выберите другой фильтр статуса или создайте новый рабочий проект.
            </p>
          </div>
        )}
      </div>

      {/* Create New Project Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowNewModal(false);
          }}
        >
          <form
            onSubmit={submitNewProject}
            className="uklad-card max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Новый рабочий проект</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="uklad-btn-secondary p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Название проекта *</label>
                <input
                  autoFocus
                  required
                  value={npTitle}
                  onChange={(e) => setNpTitle(e.target.value)}
                  placeholder="Например: Запуск нового модуля оплаты"
                  className="uklad-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Сфера / Роль</label>
                <input
                  value={npArea}
                  onChange={(e) => setNpArea(e.target.value)}
                  placeholder="Продукт · Клиент · Управление"
                  className="uklad-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                О чём проект и зачем он нужен
              </label>
              <textarea
                rows={2}
                value={npSummary}
                onChange={(e) => setNpSummary(e.target.value)}
                placeholder="Коротко: какую проблему решаем"
                className="uklad-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Образ готового результата (Definition of Done)
              </label>
              <textarea
                rows={2}
                value={npOutcome}
                onChange={(e) => setNpOutcome(e.target.value)}
                placeholder="Что конкретно должно быть готово, чтобы закрыть проект"
                className="uklad-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Ориентир срока</label>
                <input
                  type="date"
                  value={npDeadline}
                  onChange={(e) => setNpDeadline(e.target.value)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Приоритет</label>
                <select
                  value={npPriority}
                  onChange={(e) => setNpPriority(e.target.value as ProjectPriority)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="high">Высокий</option>
                  <option value="medium">Рабочий ритм</option>
                  <option value="calm">Фоновый</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Цвет метки</label>
                <select
                  value={npAccent}
                  onChange={(e) => setNpAccent(e.target.value as ProjectAccent)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="emerald">Хвойный</option>
                  <option value="sky">Морской</option>
                  <option value="amber">Янтарный</option>
                  <option value="violet">Лавандовый</option>
                  <option value="rose">Терракотовый</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Первые этапы / вехи (каждый с новой строки, необязательно)
              </label>
              <textarea
                rows={3}
                value={npMilestones}
                onChange={(e) => setNpMilestones(e.target.value)}
                placeholder={"Собрать требования\nСделать прототип\nПроверить и выкатить"}
                className="uklad-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="uklad-btn-secondary px-4 py-2 text-sm"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={!npTitle.trim()}
                className="uklad-btn-primary px-5 py-2 text-sm"
              >
                Создать проект
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
