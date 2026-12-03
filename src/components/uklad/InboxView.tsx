"use client";

import React, { useState } from "react";
import {
  BrainCircuit,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Inbox,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import type { InboxHint, UkladSnapshot } from "@/lib/uklad-types";

interface InboxViewProps {
  snapshot: UkladSnapshot;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
}

const HINT_LABEL: Record<InboxHint, string> = {
  work: "По работе",
  task: "Дело",
  thought: "Мысль / идея",
  home: "Дом / покупки",
};

export function InboxView({ snapshot, onAction }: InboxViewProps) {
  const [text, setText] = useState("");
  const [hint, setHint] = useState<InboxHint>("thought");
  const [selectedProjects, setSelectedProjects] = useState<Record<number, string>>({});

  const addRaw = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setText("");
    await onAction(
      { action: "add_inbox", text: clean, contextHint: hint },
      "Добавлено во Входящие.",
    );
  };

  const activeProjects = snapshot.projects.filter((p) => p.status !== "completed");

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header>
        <div
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--accent-ink)" }}
        >
          Буфер оперативной памяти
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Входящие ({snapshot.inbox.length})
        </h1>
        <p className="mt-1 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
          Скидывайте сюда всё без сортировки. Разбирайте раз в день за пару минут: каждая запись превращается либо в шаг, либо в знание, либо в покупку.
        </p>
      </header>

      {/* Rapid Stream Capture */}
      <form onSubmit={addRaw} className="uklad-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Выгрузите следующую мысль, обещание или идею и нажмите Enter…"
            className="uklad-input flex-1 px-4 py-3 text-[15px]"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="uklad-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Зафиксировать</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span style={{ color: "var(--ink-muted)" }}>Быстрая метка:</span>
          {(["thought", "work", "task", "home"] as InboxHint[]).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHint(h)}
              className="rounded-lg px-2.5 py-1 font-medium transition"
              style={{
                backgroundColor: hint === h ? "var(--accent-soft)" : "var(--bg-subtle)",
                color: hint === h ? "var(--accent-ink)" : "var(--ink-secondary)",
              }}
            >
              {HINT_LABEL[h]}
            </button>
          ))}
        </div>
      </form>

      {/* Inbox Triage Queue */}
      {snapshot.inbox.length > 0 ? (
        <div className="space-y-3">
          {snapshot.inbox.map((item) => {
            const chosenProj = selectedProjects[item.id] ?? "";
            return (
              <article key={item.id} className="uklad-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="uklad-badge inline-block px-2.5 py-0.5 text-xs font-medium">
                      {HINT_LABEL[item.contextHint] || "Мысль"}
                    </span>
                    <p className="pt-1 text-[16px] font-medium leading-relaxed">
                      {item.text}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        { action: "delete_inbox", id: item.id },
                        "Убрано из Входящих.",
                      )
                    }
                    title="Убрать (не требует действий)"
                    className="uklad-btn-secondary p-2"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* 1-Click Clarification Bar */}
                <div
                  className="mt-4 flex flex-wrap items-center gap-2 pt-3.5"
                  style={{ borderTop: "1px solid var(--border-subtle)" }}
                >
                  <select
                    value={chosenProj}
                    onChange={(e) =>
                      setSelectedProjects((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    aria-label="Проект для привязки"
                    className="uklad-input px-3 py-1.5 text-xs"
                  >
                    <option value="">Без проекта (личное)</option>
                    {activeProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        Проект: {p.title}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        {
                          action: "triage_inbox_to_task",
                          inboxId: item.id,
                          title: item.text,
                          projectId: chosenProj ? Number(chosenProj) : null,
                          scheduledDate: snapshot.todayKey,
                          energy: "steady",
                        },
                        "Переведено в задачу на сегодня!",
                      )
                    }
                    className="uklad-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    <CalendarCheck2 className="h-3.5 w-3.5" />
                    <span>В план сегодня</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        {
                          action: "triage_inbox_to_task",
                          inboxId: item.id,
                          title: item.text,
                          projectId: chosenProj ? Number(chosenProj) : null,
                          scheduledDate: null,
                          energy: "steady",
                        },
                        "Отправлено в бэклог задач (без жёсткой даты).",
                      )
                    }
                    className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>В бэклог</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        {
                          action: "triage_inbox_to_note",
                          inboxId: item.id,
                          title: item.text,
                          content: item.text,
                          kind: chosenProj ? "work_doc" : "atomic",
                          projectId: chosenProj ? Number(chosenProj) : null,
                        },
                        "Сохранено в заметки Второго мозга!",
                      )
                    }
                    className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    <BrainCircuit className="h-3.5 w-3.5" />
                    <span>Во Второй мозг</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void onAction(
                        {
                          action: "triage_inbox_to_household",
                          inboxId: item.id,
                          title: item.text,
                          kind: "shopping",
                        },
                        "Перенесено в список покупок!",
                      )
                    }
                    className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>В покупки</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="uklad-card flex flex-col items-center justify-center p-10 text-center">
          <CheckCircle2
            className="h-10 w-10"
            style={{ color: "var(--accent-ink)" }}
          />
          <h2 className="mt-3 text-lg font-bold">Инбокс полностью разобран</h2>
          <p
            className="mt-1 max-w-md text-sm"
            style={{ color: "var(--ink-secondary)" }}
          >
            В голове не осталось подвешенных незаписанных мелочей. Все мысли распределены по проектам, задачам или базе знаний.
          </p>
        </div>
      )}
    </div>
  );
}
