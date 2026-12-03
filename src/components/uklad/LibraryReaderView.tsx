"use client";

import React, { useMemo, useState } from "react";
import {
  BookmarkPlus,
  BookOpen,
  Check,
  Plus,
  Quote,
  X,
} from "lucide-react";
import type { UkladSnapshot } from "@/lib/uklad-types";

interface LibraryReaderViewProps {
  snapshot: UkladSnapshot;
  selectedBookId: number | null;
  onSelectBook: (id: number) => void;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
}

export function LibraryReaderView({
  snapshot,
  selectedBookId,
  onSelectBook,
  onAction,
}: LibraryReaderViewProps) {
  const activeBook = useMemo(() => {
    const found = snapshot.books.find((b) => b.id === selectedBookId);
    return found || snapshot.books[0] || null;
  }, [snapshot.books, selectedBookId]);

  const [chapterIdx, setChapterIdx] = useState(0);
  const [capturingPara, setCapturingPara] = useState<{
    chapterIndex: number;
    paragraphIndex: number;
    text: string;
  } | null>(null);
  const [quoteComment, setQuoteComment] = useState("");
  const [saveToBrain, setSaveToBrain] = useState(true);
  const [createTask, setCreateTask] = useState(false);

  // Add custom text modal
  const [showAddBook, setShowAddBook] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newText, setNewText] = useState("");

  const safeChapterIdx =
    activeBook && chapterIdx < activeBook.chapters.length ? chapterIdx : 0;
  const currentChapter = activeBook?.chapters[safeChapterIdx] || null;

  const bookHighlights = useMemo(
    () =>
      activeBook
        ? snapshot.highlights.filter((h) => h.bookId === activeBook.id)
        : [],
    [snapshot.highlights, activeBook],
  );

  const handleSaveHighlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook || !capturingPara) return;
    await onAction(
      {
        action: "add_highlight",
        bookId: activeBook.id,
        chapterIndex: capturingPara.chapterIndex,
        paragraphIndex: capturingPara.paragraphIndex,
        quote: capturingPara.text,
        comment: quoteComment.trim(),
        alsoSaveToBrain: saveToBrain,
        alsoCreateTask: createTask,
      },
      saveToBrain
        ? "Цитата сохранена и отправлена во Второй мозг!"
        : "Цитата сохранена в книге.",
    );
    setCapturingPara(null);
    setQuoteComment("");
  };

  const handleAddCustomBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newText.trim()) return;
    await onAction(
      {
        action: "create_book",
        title: newTitle.trim(),
        author: newAuthor.trim() || "Личная подборка",
        contentText: newText.trim(),
      },
      "Материал добавлен в библиотеку.",
    );
    setNewTitle("");
    setNewAuthor("");
    setNewText("");
    setShowAddBook(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent-ink)" }}
          >
            Вдумчивое чтение → Выжимка → Второй мозг
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Библиотека ({snapshot.books.length})
          </h1>
          <p className="mt-1 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
            Нажмите на любой абзац во время чтения, чтобы превратить его в заметку Второго мозга или конкретный шаг Планера.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddBook(true)}
          className="uklad-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Добавить статью / книгу</span>
        </button>
      </header>

      {/* Bookshelf Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {snapshot.books.map((book) => {
          const selected = activeBook?.id === book.id;
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => {
                onSelectBook(book.id);
                setChapterIdx(book.currentChapter || 0);
              }}
              className="rounded-2xl p-4 text-left transition"
              style={{
                backgroundColor: selected ? "var(--bg-raised)" : "var(--bg-surface)",
                border: selected
                  ? "2px solid var(--accent)"
                  : "1px solid var(--border-subtle)",
              }}
            >
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: "var(--ink-muted)" }}>{book.author}</span>
                <strong style={{ color: "var(--accent-ink)" }}>
                  {book.progressPct}%
                </strong>
              </div>
              <h2 className="mt-1 text-[15px] font-bold leading-snug">{book.title}</h2>
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--bg-subtle)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${book.progressPct}%`,
                    backgroundColor: "var(--accent)",
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Reader + Saved Quotes */}
      {activeBook && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
          {/* Calm Book Page */}
          <section className="uklad-card p-6 sm:p-8">
            <div
              className="flex flex-wrap items-center justify-between gap-3 pb-4"
              style={{ borderBottom: "1px solid var(--border-subtle)" }}
            >
              <div>
                <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
                  {activeBook.author}
                </div>
                <h2 className="text-xl font-bold">{activeBook.title}</h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeBook.chapters.map((ch, idx) => (
                  <button
                    key={ch.title}
                    type="button"
                    onClick={() => {
                      setChapterIdx(idx);
                      void onAction({
                        action: "update_reading_progress",
                        bookId: activeBook.id,
                        currentChapter: idx,
                        currentParagraph: 0,
                      });
                    }}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                    style={{
                      backgroundColor:
                        safeChapterIdx === idx
                          ? "var(--accent-soft)"
                          : "var(--bg-subtle)",
                      color:
                        safeChapterIdx === idx
                          ? "var(--accent-ink)"
                          : "var(--ink-secondary)",
                    }}
                  >
                    Глава {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {currentChapter && (
              <div className="mt-6 space-y-5">
                <h3 className="text-lg font-bold">{currentChapter.title}</h3>
                {currentChapter.paragraphs.map((para, pIdx) => (
                  <div
                    key={pIdx}
                    className="group rounded-xl p-3.5 transition"
                    style={{
                      backgroundColor:
                        capturingPara?.paragraphIndex === pIdx &&
                        capturingPara?.chapterIndex === safeChapterIdx
                          ? "var(--accent-soft)"
                          : "var(--bg-raised)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <p className="text-[16.5px] leading-[1.75]">{para}</p>
                    <div className="mt-2.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          void onAction(
                            {
                              action: "update_reading_progress",
                              bookId: activeBook.id,
                              currentChapter: safeChapterIdx,
                              currentParagraph: pIdx,
                            },
                            "Закладка чтения обновлена.",
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium opacity-70 hover:opacity-100"
                        style={{ color: "var(--ink-muted)" }}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Отметить прочитанным до сюда</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setCapturingPara({
                            chapterIndex: safeChapterIdx,
                            paragraphIndex: pIdx,
                            text: para,
                          })
                        }
                        className="uklad-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        <span>Сохранить мысль</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Right Column: Quote Capture Form + Saved Highlights */}
          <aside className="space-y-4">
            {capturingPara && (
              <form onSubmit={handleSaveHighlight} className="uklad-card space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--accent-ink)" }}
                  >
                    Сохранение цитаты
                  </span>
                  <button
                    type="button"
                    onClick={() => setCapturingPara(null)}
                    className="uklad-btn-secondary p-1"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <blockquote
                  className="rounded-xl p-3 text-sm italic"
                  style={{ backgroundColor: "var(--bg-subtle)" }}
                >
                  «{capturingPara.text}»
                </blockquote>

                <input
                  value={quoteComment}
                  onChange={(e) => setQuoteComment(e.target.value)}
                  placeholder="Ваш вывод или как применить (необязательно)…"
                  className="uklad-input w-full px-3.5 py-2 text-sm"
                />

                <div className="space-y-1.5 text-xs font-medium">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={saveToBrain}
                      onChange={(e) => setSaveToBrain(e.target.checked)}
                    />
                    <span>Сразу создать карточку во Втором мозге</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={createTask}
                      onChange={(e) => setCreateTask(e.target.checked)}
                    />
                    <span>Поставить практический шаг в Планер</span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="uklad-btn-primary inline-flex w-full items-center justify-center gap-1.5 py-2.5 text-xs"
                >
                  <Check className="h-4 w-4" />
                  <span>Сохранить</span>
                </button>
              </form>
            )}

            <section className="uklad-card p-5">
              <div className="mb-3 flex items-center gap-2">
                <Quote className="h-4 w-4" style={{ color: "var(--accent-ink)" }} />
                <h3 className="text-base font-bold">
                  Выделенные мысли ({bookHighlights.length})
                </h3>
              </div>

              {bookHighlights.length > 0 ? (
                <div className="space-y-3">
                  {bookHighlights.map((hl) => (
                    <div key={hl.id} className="uklad-raised p-3.5">
                      <p className="text-sm leading-relaxed">«{hl.quote}»</p>
                      {hl.comment && (
                        <p
                          className="mt-2 text-xs font-medium"
                          style={{ color: "var(--accent-ink)" }}
                        >
                          Вывод: {hl.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm" style={{ color: "var(--ink-secondary)" }}>
                  В этой книге пока нет сохранённых цитат. Нажмите «Сохранить мысль» под любым абзацем.
                </p>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* Add Custom Reading Material Modal */}
      {showAddBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowAddBook(false);
          }}
        >
          <form
            onSubmit={handleAddCustomBook}
            className="uklad-card w-full max-w-xl space-y-4 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Добавить статью или конспект</h2>
              <button
                type="button"
                onClick={() => setShowAddBook(false)}
                className="uklad-btn-secondary p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Название *</label>
                <input
                  required
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Название книги или статьи"
                  className="uklad-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Автор / Источник</label>
                <input
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="Имя автора или ссылка"
                  className="uklad-input w-full px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Текст (абзацы разделяются пустой строкой или переносом) *
              </label>
              <textarea
                required
                rows={7}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Вставьте текст статьи, лекции или главные выдержки…"
                className="uklad-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddBook(false)}
                className="uklad-btn-secondary px-4 py-2 text-sm"
              >
                Отмена
              </button>
              <button type="submit" className="uklad-btn-primary px-5 py-2 text-sm">
                Добавить на полку
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
