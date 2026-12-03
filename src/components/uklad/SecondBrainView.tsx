"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Briefcase,
  CalendarPlus,
  Link2,
  Network,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { NOTE_KIND_META } from "@/lib/uklad-helpers";
import type { NoteKind, UkladSnapshot } from "@/lib/uklad-types";

interface SecondBrainViewProps {
  snapshot: UkladSnapshot;
  selectedNoteId: number | null;
  onSelectNote: (id: number) => void;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
  onOpenProject: (projectId: number) => void;
  onOpenBook: (bookId: number) => void;
}

export function SecondBrainView({
  snapshot,
  selectedNoteId,
  onSelectNote,
  onAction,
  onOpenProject,
  onOpenBook,
}: SecondBrainViewProps) {
  const [kindFilter, setKindFilter] = useState<"all" | NoteKind>("all");
  const [query, setQuery] = useState("");
  const [showGraph, setShowGraph] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create note modal state
  const [newTitle, setNewTitle] = useState("");
  const [newKind, setNewKind] = useState<NoteKind>("atomic");
  const [newSummary, setNewSummary] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newProjectId, setNewProjectId] = useState("");

  // Edit active note state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editKind, setEditKind] = useState<NoteKind>("atomic");
  const [editSummary, setEditSummary] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editProjectId, setEditProjectId] = useState("");

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.notes.filter((n) => {
      if (kindFilter !== "all" && n.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [snapshot.notes, kindFilter, query]);

  const activeNote = useMemo(() => {
    const found = snapshot.notes.find((n) => n.id === selectedNoteId);
    return found || filteredNotes[0] || snapshot.notes[0] || null;
  }, [snapshot.notes, selectedNoteId, filteredNotes]);

  const projectMap = useMemo(
    () => new Map(snapshot.projects.map((p) => [p.id, p])),
    [snapshot.projects],
  );
  const bookMap = useMemo(
    () => new Map(snapshot.books.map((b) => [b.id, b])),
    [snapshot.books],
  );

  const beginEdit = () => {
    if (!activeNote) return;
    setEditTitle(activeNote.title);
    setEditKind(activeNote.kind);
    setEditSummary(activeNote.summary);
    setEditContent(activeNote.content);
    setEditTags(activeNote.tags.join(", "));
    setEditProjectId(activeNote.projectId ? String(activeNote.projectId) : "");
    setEditing(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !editTitle.trim()) return;
    await onAction(
      {
        action: "update_note",
        id: activeNote.id,
        title: editTitle.trim(),
        kind: editKind,
        summary: editSummary.trim(),
        content: editContent.trim(),
        tags: editTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        projectId: editProjectId ? Number(editProjectId) : null,
      },
      "Заметка Второго мозга обновлена.",
    );
    setEditing(false);
  };

  const submitCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAction(
      {
        action: "create_note",
        title: newTitle.trim(),
        kind: newKind,
        summary: newSummary.trim(),
        content: newContent.trim() || newTitle.trim(),
        tags: newTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        projectId: newProjectId ? Number(newProjectId) : null,
      },
      "Новая заметка сохранена во Второй мозг!",
    );
    setNewTitle("");
    setNewSummary("");
    setNewContent("");
    setNewTags("");
    setNewProjectId("");
    setShowCreateModal(false);
  };

  const turnIntoTask = async () => {
    if (!activeNote) return;
    await onAction(
      {
        action: "create_task",
        title: `Применить на практике: ${activeNote.title}`,
        notes: activeNote.summary || activeNote.content.slice(0, 180),
        domain: activeNote.projectId ? "work" : "learning",
        projectId: activeNote.projectId,
        linkedNoteId: activeNote.id,
        scheduledDate: snapshot.todayKey,
        estimateMinutes: 20,
        energy: "steady",
      },
      "На основе заметки создан шаг в Планере на сегодня!",
    );
  };

  // Compute circular coordinates for the Interactive Knowledge Graph
  const graphNodes = useMemo(() => {
    const list = snapshot.notes.slice(0, 12);
    const cx = 360;
    const cy = 175;
    const rx = 240;
    const ry = 120;
    return list.map((note, idx) => {
      const angle = (idx / Math.max(list.length, 1)) * Math.PI * 2 - Math.PI / 2;
      return {
        note,
        x: Math.round(cx + Math.cos(angle) * rx),
        y: Math.round(cy + Math.sin(angle) * ry),
      };
    });
  }, [snapshot.notes]);

  const nodePosById = useMemo(
    () => new Map(graphNodes.map((gn) => [gn.note.id, gn])),
    [graphNodes],
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-ink)" }}
          >
            Единое хранилище смыслов · Вместо 3 разрозненных разделов
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Второй мозг ({snapshot.notes.length})
          </h1>
          <p className="mt-1 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
            Рабочие чек-листы, атомарные идеи, конспекты и рефлексия в одном поиске — связаны с вашими проектами и задачами.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGraph((v) => !v)}
            className="uklad-btn-secondary inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold"
          >
            <Network className="h-4 w-4" />
            <span>{showGraph ? "Скрыть граф связей" : "Граф связей"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="uklad-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Новая запись</span>
          </button>
        </div>
      </header>

      {/* Interactive Knowledge Graph */}
      {showGraph && (
        <section className="uklad-card p-5">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Карта связей Второго мозга</h2>
              <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                Нажмите на любой узел, чтобы открыть запись и увидеть связанные проекты
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <svg
              viewBox="0 0 720 350"
              className="mx-auto h-[310px] w-full min-w-[580px] max-w-[760px]"
            >
              {/* Edges */}
              {graphNodes.flatMap((gn) =>
                gn.note.relatedNoteIds
                  .filter((targetId) => targetId > gn.note.id && nodePosById.has(targetId))
                  .map((targetId) => {
                    const target = nodePosById.get(targetId)!;
                    const highlighted =
                      activeNote?.id === gn.note.id || activeNote?.id === targetId;
                    return (
                      <line
                        key={`${gn.note.id}-${targetId}`}
                        x1={gn.x}
                        y1={gn.y}
                        x2={target.x}
                        y2={target.y}
                        stroke={highlighted ? "var(--accent)" : "var(--border-strong)"}
                        strokeWidth={highlighted ? 2.5 : 1.5}
                        strokeDasharray={highlighted ? undefined : "4 4"}
                      />
                    );
                  }),
              )}

              {/* Nodes */}
              {graphNodes.map((gn) => {
                const isSelected = activeNote?.id === gn.note.id;
                const shortLabel =
                  gn.note.title.length > 26
                    ? `${gn.note.title.slice(0, 24)}…`
                    : gn.note.title;
                return (
                  <g
                    key={gn.note.id}
                    className="cursor-pointer"
                    onClick={() => {
                      onSelectNote(gn.note.id);
                      setEditing(false);
                    }}
                  >
                    <circle
                      cx={gn.x}
                      cy={gn.y}
                      r={isSelected ? 14 : 10}
                      fill={isSelected ? "var(--accent)" : "var(--bg-raised)"}
                      stroke="var(--accent)"
                      strokeWidth={2.5}
                    />
                    <text
                      x={gn.x}
                      y={gn.y + 27}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight={isSelected ? "700" : "500"}
                      fill="var(--ink-primary)"
                    >
                      {shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}

      {/* Search & Unified Category Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "Все записи" },
              { id: "work_doc", label: "Рабочие доки и чек-листы" },
              { id: "atomic", label: "Атомарные мысли" },
              { id: "learning", label: "Конспекты обучения" },
              { id: "reflection", label: "Рефлексия" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKindFilter(tab.id)}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold transition"
              style={{
                backgroundColor:
                  kindFilter === tab.id ? "var(--accent)" : "var(--bg-surface)",
                color:
                  kindFilter === tab.id ? "var(--accent-fg)" : "var(--ink-secondary)",
                border:
                  kindFilter === tab.id
                    ? "1px solid var(--accent)"
                    : "1px solid var(--border-subtle)",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: "var(--ink-muted)" }}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по смыслу или тегу…"
            className="uklad-input w-full py-2 pl-9 pr-3.5 text-sm"
          />
        </div>
      </div>

      {/* Master-Detail Notes Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        {/* Left List */}
        <aside className="space-y-2.5">
          {filteredNotes.map((note) => {
            const selected = activeNote?.id === note.id;
            const proj = note.projectId ? projectMap.get(note.projectId) : null;
            return (
              <button
                key={note.id}
                type="button"
                onClick={() => {
                  onSelectNote(note.id);
                  setEditing(false);
                }}
                className="block w-full rounded-2xl p-4 text-left transition"
                style={{
                  backgroundColor: selected ? "var(--bg-raised)" : "var(--bg-surface)",
                  border: selected
                    ? "2px solid var(--accent)"
                    : "1px solid var(--border-subtle)",
                }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span style={{ color: "var(--accent-ink)" }} className="font-semibold">
                    {NOTE_KIND_META[note.kind].label}
                  </span>
                  {note.pinned && <Pin className="h-3.5 w-3.5" />}
                </div>
                <h2 className="mt-1 text-[15px] font-bold leading-snug">{note.title}</h2>
                <p
                  className="mt-1 line-clamp-2 text-xs leading-relaxed"
                  style={{ color: "var(--ink-secondary)" }}
                >
                  {note.summary || note.content}
                </p>
                {proj && (
                  <div
                    className="mt-2 truncate text-xs font-medium"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Проект: {proj.title}
                  </div>
                )}
              </button>
            );
          })}
        </aside>

        {/* Right Detail Reader / Editor */}
        {activeNote ? (
          <section className="uklad-card p-6 sm:p-7">
            {editing ? (
              <form onSubmit={saveEdit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Редактировать запись</h2>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="uklad-btn-secondary p-1.5"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">Заголовок</label>
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="uklad-input w-full px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Тип записи</label>
                    <select
                      value={editKind}
                      onChange={(e) => setEditKind(e.target.value as NoteKind)}
                      className="uklad-input w-full px-3 py-2 text-sm"
                    >
                      <option value="work_doc">Рабочий документ / чек-лист</option>
                      <option value="atomic">Атомарная мысль</option>
                      <option value="learning">Конспект обучения</option>
                      <option value="reflection">Рефлексия</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Проект</label>
                    <select
                      value={editProjectId}
                      onChange={(e) => setEditProjectId(e.target.value)}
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
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Выжимка в 1 фразу (чтобы схватывать суть за 3 секунды)
                  </label>
                  <input
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    className="uklad-input w-full px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">Полный текст</label>
                  <textarea
                    rows={7}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="uklad-input w-full px-3.5 py-2.5 text-[15px] leading-relaxed"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Теги через запятую
                  </label>
                  <input
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    className="uklad-input w-full px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="uklad-btn-secondary px-4 py-2 text-sm"
                  >
                    Отмена
                  </button>
                  <button type="submit" className="uklad-btn-primary px-5 py-2 text-sm">
                    Сохранить
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="uklad-badge-accent px-2.5 py-1 font-semibold">
                        {NOTE_KIND_META[activeNote.kind].label}
                      </span>
                      {activeNote.projectId && projectMap.get(activeNote.projectId) && (
                        <button
                          type="button"
                          onClick={() => onOpenProject(activeNote.projectId!)}
                          className="uklad-badge inline-flex items-center gap-1.5 px-2.5 py-1 font-medium hover:opacity-85"
                        >
                          <Briefcase className="h-3 w-3" />
                          <span>{projectMap.get(activeNote.projectId)!.title}</span>
                        </button>
                      )}
                      {activeNote.sourceBookId && bookMap.get(activeNote.sourceBookId) && (
                        <button
                          type="button"
                          onClick={() => onOpenBook(activeNote.sourceBookId!)}
                          className="uklad-badge inline-flex items-center gap-1.5 px-2.5 py-1 font-medium hover:opacity-85"
                        >
                          <BookOpen className="h-3 w-3" />
                          <span>{bookMap.get(activeNote.sourceBookId)!.title}</span>
                        </button>
                      )}
                    </div>

                    <h2 className="mt-2.5 text-xl font-bold leading-snug sm:text-2xl">
                      {activeNote.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void turnIntoTask()}
                      className="uklad-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      <span>В шаг Планера</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void onAction(
                          {
                            action: "update_note",
                            id: activeNote.id,
                            pinned: !activeNote.pinned,
                          },
                          activeNote.pinned ? "Откреплено." : "Закреплено наверху.",
                        )
                      }
                      className="uklad-btn-secondary px-3 py-2 text-xs"
                    >
                      {activeNote.pinned ? "Открепить" : "Закрепить"}
                    </button>

                    <button
                      type="button"
                      onClick={beginEdit}
                      className="uklad-btn-secondary px-3 py-2 text-xs"
                    >
                      Редактировать
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void onAction(
                          { action: "delete_note", id: activeNote.id },
                          "Запись удалена.",
                        )
                      }
                      className="uklad-btn-secondary p-2"
                      title="Удалить заметку"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 1-Sentence Progressive Summary */}
                {activeNote.summary && (
                  <div
                    className="rounded-2xl p-4"
                    style={{
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-ink)",
                    }}
                  >
                    <div className="text-xs font-bold uppercase tracking-wider">
                      Суть в одной фразе
                    </div>
                    <p className="mt-1 text-[15px] font-medium leading-relaxed">
                      {activeNote.summary}
                    </p>
                  </div>
                )}

                {/* Readable Body */}
                <div className="whitespace-pre-wrap text-[16px] leading-[1.7]">
                  {activeNote.content}
                </div>

                {/* Tags */}
                {activeNote.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {activeNote.tags.map((tag) => (
                      <span
                        key={tag}
                        className="uklad-badge px-2.5 py-1 text-xs font-medium"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Bidirectional Knowledge Links */}
                <div
                  className="space-y-3 pt-4"
                  style={{ borderTop: "1px solid var(--border-subtle)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-sm font-bold">
                      <Link2 className="h-4 w-4" />
                      <span>Связанные мысли ({activeNote.relatedNoteIds.length})</span>
                    </div>

                    <select
                      value=""
                      onChange={(e) => {
                        if (!e.target.value) return;
                        void onAction(
                          {
                            action: "toggle_note_link",
                            noteId: activeNote.id,
                            targetNoteId: Number(e.target.value),
                          },
                          "Двусторонняя связь обновлена.",
                        );
                      }}
                      className="uklad-input px-3 py-1.5 text-xs"
                    >
                      <option value="">+ Связать / отвязать с другой записью…</option>
                      {snapshot.notes
                        .filter((n) => n.id !== activeNote.id)
                        .map((n) => {
                          const linked = activeNote.relatedNoteIds.includes(n.id);
                          return (
                            <option key={n.id} value={n.id}>
                              {linked ? "✓ Отвязать: " : "Связать: "}
                              {n.title}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {activeNote.relatedNoteIds.length > 0 && (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {activeNote.relatedNoteIds.map((relId) => {
                        const rel = snapshot.notes.find((n) => n.id === relId);
                        if (!rel) return null;
                        return (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => onSelectNote(rel.id)}
                            className="uklad-raised p-3.5 text-left transition hover:opacity-90"
                          >
                            <div className="text-sm font-semibold">{rel.title}</div>
                            <div
                              className="mt-0.5 line-clamp-1 text-xs"
                              style={{ color: "var(--ink-muted)" }}
                            >
                              {rel.summary || rel.content}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        ) : null}
      </div>

      {/* Create Note Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCreateModal(false);
          }}
        >
          <form
            onSubmit={submitCreateNote}
            className="uklad-card max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Новая запись во Второй мозг</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="uklad-btn-secondary p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Заголовок *</label>
              <input
                autoFocus
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Сформулируйте мысль или название чек-листа"
                className="uklad-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Категория смысла</label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as NoteKind)}
                  className="uklad-input w-full px-3 py-2 text-sm"
                >
                  <option value="atomic">Атомарная мысль</option>
                  <option value="work_doc">Рабочий документ / чек-лист</option>
                  <option value="learning">Конспект обучения</option>
                  <option value="reflection">Рефлексия</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Связать с проектом (необязательно)
                </label>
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
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Выжимка в 1 фразу (главный вывод)
              </label>
              <input
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Короткая суть, чтобы не перечитывать весь текст"
                className="uklad-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Содержание</label>
              <textarea
                rows={5}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Развёрнутая заметка, шаги, примеры…"
                className="uklad-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Теги через запятую</label>
              <input
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
                placeholder="работа, фокус, чек-лист"
                className="uklad-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="uklad-btn-secondary px-4 py-2 text-sm"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="uklad-btn-primary px-5 py-2 text-sm"
              >
                Сохранить запись
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
