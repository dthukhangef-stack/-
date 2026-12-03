"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  CalendarCheck2,
  Check,
  Inbox,
  ShoppingBag,
  X,
} from "lucide-react";
import type { WorkProjectDto } from "@/lib/uklad-types";

type QuickMode = "inbox" | "task" | "note" | "shopping";

interface QuickBrainDumpModalProps {
  open: boolean;
  onClose: () => void;
  projects: WorkProjectDto[];
  todayKey: string;
  onAction: (payload: Record<string, unknown>, toastMsg: string) => Promise<void>;
}

export function QuickBrainDumpModal({
  open,
  onClose,
  projects,
  todayKey,
  onAction,
}: QuickBrainDumpModalProps) {
  const [mode, setMode] = useState<QuickMode>("inbox");
  const [text, setText] = useState("");
  const [details, setDetails] = useState("");
  const [projectId, setProjectId] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, saving]);

  if (!open) return null;

  const submit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = text.trim();
    if (!clean || saving) return;

    setSaving(true);
    try {
      if (mode === "inbox") {
        await onAction(
          {
            action: "add_inbox",
            text: details.trim() ? `${clean} — ${details.trim()}` : clean,
            contextHint: projectId ? "work" : "thought",
          },
          "Мысль выгружена во Входящие. Продолжайте спокойно работать.",
        );
      } else if (mode === "task") {
        await onAction(
          {
            action: "create_task",
            title: clean,
            notes: details.trim(),
            projectId: projectId ? Number(projectId) : null,
            domain: projectId ? "work" : "personal",
            scheduledDate: todayKey,
            estimateMinutes: 20,
            energy: "steady",
          },
          "Задача добавлена в план на сегодня без смены экрана.",
        );
      } else if (mode === "note") {
        await onAction(
          {
            action: "create_note",
            title: clean,
            summary: details.trim().slice(0, 140),
            content: details.trim() || clean,
            kind: projectId ? "work_doc" : "atomic",
            projectId: projectId ? Number(projectId) : null,
            tags: ["быстрая запись"],
          },
          "Заметка сохранена во Второй мозг.",
        );
      } else {
        await onAction(
          {
            action: "add_household",
            kind: "shopping",
            title: clean,
            roomOrCategory: "Покупки",
            cadenceLabel: details.trim() || "Список",
            dueToday: true,
          },
          "Добавлено в список покупок.",
        );
      }
      setText("");
      setDetails("");
      setProjectId("");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const modes: { id: QuickMode; label: string; hint: string; icon: React.ElementType }[] = [
    {
      id: "inbox",
      label: "Во Входящие",
      hint: "Не думать сейчас, разобрать позже",
      icon: Inbox,
    },
    {
      id: "task",
      label: "В план сегодня",
      hint: "Конкретный шаг на день",
      icon: CalendarCheck2,
    },
    {
      id: "note",
      label: "Во Второй мозг",
      hint: "Идея, знание или чек-лист",
      icon: BrainCircuit,
    },
    {
      id: "shopping",
      label: "В покупки",
      hint: "Бытовая мелочь",
      icon: ShoppingBag,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-14 backdrop-blur-[2px] sm:items-center sm:pt-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="brain-dump-title"
        className="uklad-card w-full max-w-xl overflow-hidden shadow-2xl"
      >
        <div
          className="flex items-start justify-between gap-4 px-6 py-5"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--accent-ink)" }}
            >
              Быстрая разгрузка головы · ⌘K
            </div>
            <h2 id="brain-dump-title" className="mt-1 text-lg font-bold">
              Выгрузить из памяти за 3 секунды
            </h2>
            <p className="mt-0.5 text-sm" style={{ color: "var(--ink-secondary)" }}>
              Экран не переключится — вы останетесь там, где сейчас работаете.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="uklad-btn-secondary p-2"
            aria-label="Закрыть окно"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4 p-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {modes.map((m) => {
              const Icon = m.icon;
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className="rounded-xl p-2.5 text-left transition"
                  style={{
                    backgroundColor: selected ? "var(--accent-soft)" : "var(--bg-raised)",
                    color: selected ? "var(--accent-ink)" : "var(--ink-secondary)",
                    border: selected
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border-subtle)",
                  }}
                >
                  <Icon className="mb-1 h-4 w-4" />
                  <div className="text-xs font-semibold leading-tight">{m.label}</div>
                </button>
              );
            })}
          </div>

          <div>
            <input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                mode === "inbox"
                  ? "Что крутится в голове? (нажмите Enter для сохранения)"
                  : mode === "task"
                    ? "Какой маленький физический шаг нужно сделать?"
                    : mode === "note"
                      ? "Заголовок мысли или наблюдения"
                      : "Что нужно купить?"
              }
              className="uklad-input w-full px-4 py-3 text-[15px]"
            />
          </div>

          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={2}
            placeholder="Подробности или ссылка (необязательно)"
            className="uklad-input w-full resize-y px-4 py-2.5 text-sm"
          />

          {(mode === "task" || mode === "note") && (
            <div>
              <label
                className="mb-1 block text-xs font-medium"
                style={{ color: "var(--ink-secondary)" }}
              >
                Привязать к рабочему проекту (необязательно)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="uklad-input w-full px-3.5 py-2 text-sm"
              >
                <option value="">Без привязки к проекту</option>
                {projects
                  .filter((p) => p.status !== "completed")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
              {modes.find((m) => m.id === mode)?.hint}
            </span>
            <button
              type="submit"
              disabled={!text.trim() || saving}
              className="uklad-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
            >
              <Check className="h-4 w-4" />
              <span>{saving ? "Сохраняю…" : "Сохранить"}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
