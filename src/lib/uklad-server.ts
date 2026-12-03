import { asc, desc, eq, lt, and, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  bookHighlights,
  books,
  financeBills,
  financeTransactions,
  householdItems,
  inboxItems,
  knowledgeNotes,
  projectMilestones,
  systemMeta,
  tasks,
  workProjects,
} from "@/db/schema";
import { ensureDatabaseReady, localDateKey } from "@/db/seed";
import type {
  InboxHint,
  NoteKind,
  ProjectAccent,
  ProjectPriority,
  ProjectStatus,
  TaskDomain,
  TaskEnergy,
  TaskStatus,
  UkladSnapshot,
} from "./uklad-types";

export async function getUkladSnapshot(): Promise<UkladSnapshot> {
  await ensureDatabaseReady();
  const todayKey = localDateKey(0);

  const [
    metaRows,
    inboxRows,
    projectRows,
    milestoneRows,
    taskRows,
    noteRows,
    bookRows,
    highlightRows,
    householdRows,
    billRows,
    txRows,
  ] = await Promise.all([
    db.select().from(systemMeta),
    db
      .select()
      .from(inboxItems)
      .where(eq(inboxItems.processed, false))
      .orderBy(desc(inboxItems.id)),
    db.select().from(workProjects).orderBy(asc(workProjects.id)),
    db
      .select()
      .from(projectMilestones)
      .orderBy(asc(projectMilestones.sortOrder), asc(projectMilestones.id)),
    db.select().from(tasks).orderBy(asc(tasks.id)),
    db.select().from(knowledgeNotes).orderBy(desc(knowledgeNotes.pinned), desc(knowledgeNotes.updatedAt), desc(knowledgeNotes.id)),
    db.select().from(books).orderBy(asc(books.id)),
    db.select().from(bookHighlights).orderBy(desc(bookHighlights.id)),
    db.select().from(householdItems).orderBy(asc(householdItems.done), desc(householdItems.dueToday), asc(householdItems.id)),
    db.select().from(financeBills).orderBy(asc(financeBills.paidThisMonth), asc(financeBills.id)),
    db.select().from(financeTransactions).orderBy(desc(financeTransactions.dateKey), desc(financeTransactions.id)),
  ]);

  const metaMap = new Map(metaRows.map((row) => [row.key, row.value]));

  return {
    todayKey,
    dailyIntention:
      metaMap.get("daily_intention") ??
      "Держать фокус на одном важном деле за раз, а всё лишнее выгружать во Входящие.",
    focusSessionsCount: Number(metaMap.get("focus_sessions_count") ?? "0") || 0,
    reserveGoal: Number(metaMap.get("reserve_goal") ?? "35000") || 35000,
    inbox: inboxRows.map((row) => ({
      id: row.id,
      text: row.text,
      contextHint: (row.contextHint as InboxHint) || "thought",
      processed: row.processed,
      createdAt: row.createdAt.toISOString(),
    })),
    projects: projectRows.map((row) => ({
      id: row.id,
      title: row.title,
      areaLabel: row.areaLabel,
      summary: row.summary,
      outcome: row.outcome,
      status: (row.status as ProjectStatus) || "active",
      priority: (row.priority as ProjectPriority) || "medium",
      deadline: row.deadline ?? null,
      nextStepHint: row.nextStepHint,
      accent: (row.accent as ProjectAccent) || "emerald",
      createdAt: row.createdAt.toISOString(),
    })),
    milestones: milestoneRows.map((row) => ({
      id: row.id,
      projectId: row.projectId,
      title: row.title,
      done: row.done,
      sortOrder: row.sortOrder,
    })),
    tasks: taskRows.map((row) => ({
      id: row.id,
      title: row.title,
      notes: row.notes,
      status: (row.status as TaskStatus) || "todo",
      domain: (row.domain as TaskDomain) || "work",
      projectId: row.projectId ?? null,
      linkedNoteId: row.linkedNoteId ?? null,
      linkedBookId: row.linkedBookId ?? null,
      scheduledDate: row.scheduledDate ?? null,
      scheduledTime: row.scheduledTime ?? null,
      estimateMinutes: row.estimateMinutes ?? null,
      energy: (row.energy as TaskEnergy) || "steady",
      isTopFocus: row.isTopFocus,
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    })),
    notes: noteRows.map((row) => ({
      id: row.id,
      title: row.title,
      kind: (row.kind as NoteKind) || "atomic",
      summary: row.summary,
      content: row.content,
      tags: Array.isArray(row.tags) ? row.tags : [],
      projectId: row.projectId ?? null,
      sourceBookId: row.sourceBookId ?? null,
      relatedNoteIds: Array.isArray(row.relatedNoteIds) ? row.relatedNoteIds : [],
      pinned: row.pinned,
      updatedAt: row.updatedAt.toISOString(),
    })),
    books: bookRows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      author: row.author,
      subtitle: row.subtitle,
      status: (row.status as "reading" | "planned" | "finished") || "reading",
      tags: Array.isArray(row.tags) ? row.tags : [],
      chapters: Array.isArray(row.chapters) ? row.chapters : [],
      currentChapter: row.currentChapter,
      currentParagraph: row.currentParagraph,
      progressPct: row.progressPct,
    })),
    highlights: highlightRows.map((row) => ({
      id: row.id,
      bookId: row.bookId,
      chapterIndex: row.chapterIndex,
      paragraphIndex: row.paragraphIndex,
      quote: row.quote,
      comment: row.comment,
      color: row.color,
      createdAt: row.createdAt.toISOString(),
    })),
    household: householdRows.map((row) => ({
      id: row.id,
      kind: row.kind === "shopping" ? "shopping" : "chore",
      title: row.title,
      roomOrCategory: row.roomOrCategory,
      cadenceLabel: row.cadenceLabel,
      dueToday: row.dueToday,
      done: row.done,
      createdAt: row.createdAt.toISOString(),
    })),
    bills: billRows.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      amount: row.amount,
      dueDayLabel: row.dueDayLabel,
      paidThisMonth: row.paidThisMonth,
    })),
    transactions: txRows.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      kind: row.kind === "income" ? "income" : "expense",
      amount: row.amount,
      dateKey: row.dateKey,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}

async function upsertMeta(key: string, value: string): Promise<void> {
  const existing = await db.select().from(systemMeta).where(eq(systemMeta.key, key));
  if (existing.length > 0) {
    await db.update(systemMeta).set({ value }).where(eq(systemMeta.key, key));
  } else {
    await db.insert(systemMeta).values({ key, value });
  }
}

export async function runUkladAction(payload: Record<string, unknown>): Promise<UkladSnapshot> {
  await ensureDatabaseReady();
  const action = String(payload.action || "");
  const todayKey = localDateKey(0);

  switch (action) {
    case "update_intention": {
      const value = String(payload.dailyIntention ?? "").trim();
      await upsertMeta("daily_intention", value);
      break;
    }

    case "complete_focus_session": {
      const rows = await db.select().from(systemMeta).where(eq(systemMeta.key, "focus_sessions_count"));
      const current = Number(rows[0]?.value ?? "0") || 0;
      await upsertMeta("focus_sessions_count", String(current + 1));
      if (typeof payload.markTaskDoneId === "number") {
        await db
          .update(tasks)
          .set({ status: "done", completedAt: new Date() })
          .where(eq(tasks.id, payload.markTaskDoneId));
      }
      break;
    }

    case "add_inbox": {
      const text = String(payload.text ?? "").trim();
      if (text) {
        const contextHint = String(payload.contextHint ?? "thought");
        await db.insert(inboxItems).values({
          text,
          contextHint,
          processed: false,
        });
      }
      break;
    }

    case "delete_inbox": {
      const id = Number(payload.id);
      if (id) {
        await db.update(inboxItems).set({ processed: true }).where(eq(inboxItems.id, id));
      }
      break;
    }

    case "triage_inbox_to_task": {
      const inboxId = Number(payload.inboxId);
      const title = String(payload.title ?? "").trim();
      if (title) {
        await db.insert(tasks).values({
          title,
          notes: String(payload.notes ?? "").trim(),
          status: "todo",
          domain: (payload.domain as TaskDomain) || (payload.projectId ? "work" : "personal"),
          projectId: payload.projectId ? Number(payload.projectId) : null,
          scheduledDate: payload.scheduledDate === null ? null : String(payload.scheduledDate ?? todayKey),
          scheduledTime: payload.scheduledTime ? String(payload.scheduledTime) : null,
          estimateMinutes: payload.estimateMinutes ? Number(payload.estimateMinutes) : 20,
          energy: (payload.energy as TaskEnergy) || "steady",
          isTopFocus: Boolean(payload.isTopFocus),
        });
        if (inboxId) {
          await db.update(inboxItems).set({ processed: true }).where(eq(inboxItems.id, inboxId));
        }
      }
      break;
    }

    case "triage_inbox_to_note": {
      const inboxId = Number(payload.inboxId);
      const title = String(payload.title ?? "").trim();
      const content = String(payload.content ?? title).trim();
      if (title) {
        await db.insert(knowledgeNotes).values({
          title: title.length > 90 ? `${title.slice(0, 87)}…` : title,
          kind: (payload.kind as NoteKind) || "atomic",
          summary: String(payload.summary ?? "").trim(),
          content,
          tags: Array.isArray(payload.tags) ? (payload.tags as string[]) : ["входящие"],
          projectId: payload.projectId ? Number(payload.projectId) : null,
          relatedNoteIds: [],
          pinned: false,
        });
        if (inboxId) {
          await db.update(inboxItems).set({ processed: true }).where(eq(inboxItems.id, inboxId));
        }
      }
      break;
    }

    case "triage_inbox_to_household": {
      const inboxId = Number(payload.inboxId);
      const title = String(payload.title ?? "").trim();
      if (title) {
        await db.insert(householdItems).values({
          kind: payload.kind === "chore" ? "chore" : "shopping",
          title,
          roomOrCategory: payload.kind === "chore" ? "Дом" : "Покупки",
          cadenceLabel: payload.kind === "chore" ? "Разово" : "Список",
          dueToday: true,
          done: false,
        });
        if (inboxId) {
          await db.update(inboxItems).set({ processed: true }).where(eq(inboxItems.id, inboxId));
        }
      }
      break;
    }

    case "create_project": {
      const title = String(payload.title ?? "").trim();
      if (title) {
        const [created] = await db
          .insert(workProjects)
          .values({
            title,
            areaLabel: String(payload.areaLabel ?? "Работа").trim() || "Работа",
            summary: String(payload.summary ?? "").trim() || "Рабочий проект",
            outcome: String(payload.outcome ?? "").trim(),
            status: (payload.status as ProjectStatus) || "active",
            priority: (payload.priority as ProjectPriority) || "medium",
            deadline: payload.deadline ? String(payload.deadline) : null,
            nextStepHint: String(payload.nextStepHint ?? "").trim(),
            accent: (payload.accent as ProjectAccent) || "emerald",
          })
          .returning();

        if (Array.isArray(payload.initialMilestones) && created) {
          const items = (payload.initialMilestones as string[])
            .map((m) => String(m).trim())
            .filter(Boolean);
          if (items.length > 0) {
            await db.insert(projectMilestones).values(
              items.map((m, idx) => ({
                projectId: created.id,
                title: m,
                done: false,
                sortOrder: idx + 1,
              })),
            );
          }
        }
      }
      break;
    }

    case "update_project": {
      const id = Number(payload.id);
      if (id) {
        const patch: Partial<typeof workProjects.$inferInsert> = {};
        if (payload.title !== undefined) patch.title = String(payload.title).trim();
        if (payload.areaLabel !== undefined) patch.areaLabel = String(payload.areaLabel).trim();
        if (payload.summary !== undefined) patch.summary = String(payload.summary).trim();
        if (payload.outcome !== undefined) patch.outcome = String(payload.outcome).trim();
        if (payload.status !== undefined) patch.status = payload.status as ProjectStatus;
        if (payload.priority !== undefined) patch.priority = payload.priority as ProjectPriority;
        if (payload.deadline !== undefined) patch.deadline = payload.deadline ? String(payload.deadline) : null;
        if (payload.nextStepHint !== undefined) patch.nextStepHint = String(payload.nextStepHint).trim();
        if (payload.accent !== undefined) patch.accent = payload.accent as ProjectAccent;
        await db.update(workProjects).set(patch).where(eq(workProjects.id, id));
      }
      break;
    }

    case "delete_project": {
      const id = Number(payload.id);
      if (id) {
        await db.delete(projectMilestones).where(eq(projectMilestones.projectId, id));
        await db.update(tasks).set({ projectId: null }).where(eq(tasks.projectId, id));
        await db.update(knowledgeNotes).set({ projectId: null }).where(eq(knowledgeNotes.projectId, id));
        await db.delete(workProjects).where(eq(workProjects.id, id));
      }
      break;
    }

    case "add_milestone": {
      const projectId = Number(payload.projectId);
      const title = String(payload.title ?? "").trim();
      if (projectId && title) {
        const existing = await db
          .select()
          .from(projectMilestones)
          .where(eq(projectMilestones.projectId, projectId));
        await db.insert(projectMilestones).values({
          projectId,
          title,
          done: false,
          sortOrder: existing.length + 1,
        });
      }
      break;
    }

    case "toggle_milestone": {
      const id = Number(payload.id);
      if (id) {
        const [row] = await db.select().from(projectMilestones).where(eq(projectMilestones.id, id));
        if (row) {
          await db
            .update(projectMilestones)
            .set({ done: !row.done })
            .where(eq(projectMilestones.id, id));
        }
      }
      break;
    }

    case "delete_milestone": {
      const id = Number(payload.id);
      if (id) {
        await db.delete(projectMilestones).where(eq(projectMilestones.id, id));
      }
      break;
    }

    case "create_task": {
      const title = String(payload.title ?? "").trim();
      if (title) {
        await db.insert(tasks).values({
          title,
          notes: String(payload.notes ?? "").trim(),
          status: (payload.status as TaskStatus) || "todo",
          domain: (payload.domain as TaskDomain) || "work",
          projectId: payload.projectId ? Number(payload.projectId) : null,
          linkedNoteId: payload.linkedNoteId ? Number(payload.linkedNoteId) : null,
          linkedBookId: payload.linkedBookId ? Number(payload.linkedBookId) : null,
          scheduledDate:
            payload.scheduledDate === null || payload.scheduledDate === ""
              ? null
              : String(payload.scheduledDate ?? todayKey),
          scheduledTime: payload.scheduledTime ? String(payload.scheduledTime) : null,
          estimateMinutes: payload.estimateMinutes ? Number(payload.estimateMinutes) : null,
          energy: (payload.energy as TaskEnergy) || "steady",
          isTopFocus: Boolean(payload.isTopFocus),
        });
      }
      break;
    }

    case "update_task": {
      const id = Number(payload.id);
      if (id) {
        const patch: Partial<typeof tasks.$inferInsert> = {};
        if (payload.title !== undefined) patch.title = String(payload.title).trim();
        if (payload.notes !== undefined) patch.notes = String(payload.notes).trim();
        if (payload.status !== undefined) {
          patch.status = payload.status as TaskStatus;
          patch.completedAt = payload.status === "done" ? new Date() : null;
        }
        if (payload.domain !== undefined) patch.domain = payload.domain as TaskDomain;
        if (payload.projectId !== undefined)
          patch.projectId = payload.projectId ? Number(payload.projectId) : null;
        if (payload.linkedNoteId !== undefined)
          patch.linkedNoteId = payload.linkedNoteId ? Number(payload.linkedNoteId) : null;
        if (payload.scheduledDate !== undefined)
          patch.scheduledDate = payload.scheduledDate ? String(payload.scheduledDate) : null;
        if (payload.scheduledTime !== undefined)
          patch.scheduledTime = payload.scheduledTime ? String(payload.scheduledTime) : null;
        if (payload.estimateMinutes !== undefined)
          patch.estimateMinutes = payload.estimateMinutes ? Number(payload.estimateMinutes) : null;
        if (payload.energy !== undefined) patch.energy = payload.energy as TaskEnergy;
        if (payload.isTopFocus !== undefined) patch.isTopFocus = Boolean(payload.isTopFocus);
        await db.update(tasks).set(patch).where(eq(tasks.id, id));
      }
      break;
    }

    case "toggle_task_done": {
      const id = Number(payload.id);
      if (id) {
        const [row] = await db.select().from(tasks).where(eq(tasks.id, id));
        if (row) {
          const nextDone = row.status !== "done";
          await db
            .update(tasks)
            .set({
              status: nextDone ? "done" : "todo",
              completedAt: nextDone ? new Date() : null,
            })
            .where(eq(tasks.id, id));
        }
      }
      break;
    }

    case "toggle_task_top_focus": {
      const id = Number(payload.id);
      if (id) {
        const [row] = await db.select().from(tasks).where(eq(tasks.id, id));
        if (row) {
          await db
            .update(tasks)
            .set({
              isTopFocus: !row.isTopFocus,
              scheduledDate: !row.isTopFocus && !row.scheduledDate ? todayKey : row.scheduledDate,
            })
            .where(eq(tasks.id, id));
        }
      }
      break;
    }

    case "move_overdue_to_today": {
      await db
        .update(tasks)
        .set({ scheduledDate: todayKey })
        .where(and(ne(tasks.status, "done"), lt(tasks.scheduledDate, todayKey)));
      break;
    }

    case "delete_task": {
      const id = Number(payload.id);
      if (id) {
        await db.delete(tasks).where(eq(tasks.id, id));
      }
      break;
    }

    case "create_note": {
      const title = String(payload.title ?? "").trim();
      const content = String(payload.content ?? "").trim();
      if (title) {
        const relatedIds = Array.isArray(payload.relatedNoteIds)
          ? (payload.relatedNoteIds as number[]).map(Number).filter(Boolean)
          : [];
        const [inserted] = await db
          .insert(knowledgeNotes)
          .values({
            title,
            kind: (payload.kind as NoteKind) || "atomic",
            summary: String(payload.summary ?? "").trim(),
            content: content || title,
            tags: Array.isArray(payload.tags)
              ? (payload.tags as string[]).map((t) => String(t).trim()).filter(Boolean)
              : [],
            projectId: payload.projectId ? Number(payload.projectId) : null,
            sourceBookId: payload.sourceBookId ? Number(payload.sourceBookId) : null,
            relatedNoteIds: relatedIds,
            pinned: Boolean(payload.pinned),
          })
          .returning();

        // Sync reverse links
        if (inserted && relatedIds.length > 0) {
          for (const targetId of relatedIds) {
            const [target] = await db
              .select()
              .from(knowledgeNotes)
              .where(eq(knowledgeNotes.id, targetId));
            if (target) {
              const nextRel = Array.from(new Set([...(target.relatedNoteIds || []), inserted.id]));
              await db
                .update(knowledgeNotes)
                .set({ relatedNoteIds: nextRel })
                .where(eq(knowledgeNotes.id, targetId));
            }
          }
        }
      }
      break;
    }

    case "update_note": {
      const id = Number(payload.id);
      if (id) {
        const patch: Partial<typeof knowledgeNotes.$inferInsert> = {
          updatedAt: new Date(),
        };
        if (payload.title !== undefined) patch.title = String(payload.title).trim();
        if (payload.kind !== undefined) patch.kind = payload.kind as NoteKind;
        if (payload.summary !== undefined) patch.summary = String(payload.summary).trim();
        if (payload.content !== undefined) patch.content = String(payload.content).trim();
        if (payload.tags !== undefined && Array.isArray(payload.tags)) {
          patch.tags = (payload.tags as string[]).map((t) => String(t).trim()).filter(Boolean);
        }
        if (payload.projectId !== undefined) {
          patch.projectId = payload.projectId ? Number(payload.projectId) : null;
        }
        if (payload.pinned !== undefined) patch.pinned = Boolean(payload.pinned);
        await db.update(knowledgeNotes).set(patch).where(eq(knowledgeNotes.id, id));
      }
      break;
    }

    case "toggle_note_link": {
      const noteId = Number(payload.noteId);
      const targetNoteId = Number(payload.targetNoteId);
      if (noteId && targetNoteId && noteId !== targetNoteId) {
        const [n1] = await db.select().from(knowledgeNotes).where(eq(knowledgeNotes.id, noteId));
        const [n2] = await db.select().from(knowledgeNotes).where(eq(knowledgeNotes.id, targetNoteId));
        if (n1 && n2) {
          const already = (n1.relatedNoteIds || []).includes(targetNoteId);
          const next1 = already
            ? (n1.relatedNoteIds || []).filter((x) => x !== targetNoteId)
            : [...(n1.relatedNoteIds || []), targetNoteId];
          const next2 = already
            ? (n2.relatedNoteIds || []).filter((x) => x !== noteId)
            : Array.from(new Set([...(n2.relatedNoteIds || []), noteId]));
          await db.update(knowledgeNotes).set({ relatedNoteIds: next1 }).where(eq(knowledgeNotes.id, noteId));
          await db.update(knowledgeNotes).set({ relatedNoteIds: next2 }).where(eq(knowledgeNotes.id, targetNoteId));
        }
      }
      break;
    }

    case "delete_note": {
      const id = Number(payload.id);
      if (id) {
        await db.update(tasks).set({ linkedNoteId: null }).where(eq(tasks.linkedNoteId, id));
        await db.delete(knowledgeNotes).where(eq(knowledgeNotes.id, id));
      }
      break;
    }

    case "update_reading_progress": {
      const bookId = Number(payload.bookId);
      const currentChapter = Number(payload.currentChapter ?? 0);
      const currentParagraph = Number(payload.currentParagraph ?? 0);
      if (bookId) {
        const [book] = await db.select().from(books).where(eq(books.id, bookId));
        if (book) {
          const totalParas = (book.chapters || []).reduce(
            (sum, ch) => sum + (ch.paragraphs?.length || 0),
            0,
          );
          let seenParas = 0;
          (book.chapters || []).forEach((ch, idx) => {
            if (idx < currentChapter) seenParas += ch.paragraphs?.length || 0;
            else if (idx === currentChapter) seenParas += currentParagraph + 1;
          });
          const pct = totalParas > 0 ? Math.min(100, Math.round((seenParas / totalParas) * 100)) : 0;
          await db
            .update(books)
            .set({
              currentChapter,
              currentParagraph,
              progressPct: pct,
              status: pct >= 100 ? "finished" : "reading",
            })
            .where(eq(books.id, bookId));
        }
      }
      break;
    }

    case "add_highlight": {
      const bookId = Number(payload.bookId);
      const quote = String(payload.quote ?? "").trim();
      const comment = String(payload.comment ?? "").trim();
      if (bookId && quote) {
        await db.insert(bookHighlights).values({
          bookId,
          chapterIndex: Number(payload.chapterIndex ?? 0),
          paragraphIndex: Number(payload.paragraphIndex ?? 0),
          quote,
          comment,
          color: String(payload.color ?? "emerald"),
        });

        const [book] = await db.select().from(books).where(eq(books.id, bookId));

        if (payload.alsoSaveToBrain) {
          await db.insert(knowledgeNotes).values({
            title: quote.length > 72 ? `${quote.slice(0, 69)}…` : quote,
            kind: "atomic",
            summary: comment || `Мысль из книги «${book?.title ?? "Библиотека"}»`,
            content: `«${quote}»\n\n${comment ? `Комментарий: ${comment}` : ""}`.trim(),
            tags: book?.tags?.length ? book.tags : ["чтение", "цитата"],
            sourceBookId: bookId,
            relatedNoteIds: [],
            pinned: false,
          });
        }

        if (payload.alsoCreateTask) {
          await db.insert(tasks).values({
            title: comment || `Применить идею: ${quote.slice(0, 55)}…`,
            notes: `Источник: «${book?.title ?? "Книга"}» — «${quote}»`,
            status: "todo",
            domain: "learning",
            linkedBookId: bookId,
            scheduledDate: todayKey,
            estimateMinutes: 15,
            energy: "light",
            isTopFocus: false,
          });
        }
      }
      break;
    }

    case "create_book": {
      const title = String(payload.title ?? "").trim();
      const rawText = String(payload.contentText ?? "").trim();
      if (title && rawText) {
        const paragraphs = rawText
          .split(/\n{2,}|\r?\n/)
          .map((p) => p.trim())
          .filter(Boolean);
        await db.insert(books).values({
          slug: `custom-${Date.now()}`,
          title,
          author: String(payload.author ?? "Личный материал").trim() || "Личный материал",
          subtitle: String(payload.subtitle ?? "Добавлено для вдумчивого чтения").trim(),
          status: "reading",
          tags: ["своё чтение"],
          currentChapter: 0,
          currentParagraph: 0,
          progressPct: 10,
          chapters: [
            {
              title: String(payload.chapterTitle ?? "Основной текст").trim() || "Основной текст",
              paragraphs: paragraphs.length > 0 ? paragraphs : [rawText],
            },
          ],
        });
      }
      break;
    }

    case "add_household": {
      const title = String(payload.title ?? "").trim();
      if (title) {
        await db.insert(householdItems).values({
          kind: payload.kind === "shopping" ? "shopping" : "chore",
          title,
          roomOrCategory:
            String(payload.roomOrCategory ?? "").trim() ||
            (payload.kind === "shopping" ? "Покупки" : "Дом"),
          cadenceLabel: String(payload.cadenceLabel ?? "").trim(),
          dueToday: payload.dueToday !== undefined ? Boolean(payload.dueToday) : true,
          done: false,
        });
      }
      break;
    }

    case "toggle_household": {
      const id = Number(payload.id);
      if (id) {
        const [row] = await db.select().from(householdItems).where(eq(householdItems.id, id));
        if (row) {
          await db
            .update(householdItems)
            .set({ done: !row.done })
            .where(eq(householdItems.id, id));
        }
      }
      break;
    }

    case "delete_household": {
      const id = Number(payload.id);
      if (id) {
        await db.delete(householdItems).where(eq(householdItems.id, id));
      }
      break;
    }

    case "toggle_bill_paid": {
      const id = Number(payload.id);
      if (id) {
        const [row] = await db.select().from(financeBills).where(eq(financeBills.id, id));
        if (row) {
          await db
            .update(financeBills)
            .set({ paidThisMonth: !row.paidThisMonth })
            .where(eq(financeBills.id, id));
        }
      }
      break;
    }

    case "add_bill": {
      const title = String(payload.title ?? "").trim();
      const amount = Number(payload.amount ?? 0);
      if (title && amount > 0) {
        await db.insert(financeBills).values({
          title,
          category: String(payload.category ?? "Регулярное").trim() || "Регулярное",
          amount: Math.round(amount),
          dueDayLabel: String(payload.dueDayLabel ?? "Ежемесячно").trim(),
          paidThisMonth: false,
        });
      }
      break;
    }

    case "add_transaction": {
      const title = String(payload.title ?? "").trim();
      const amount = Number(payload.amount ?? 0);
      if (title && amount > 0) {
        await db.insert(financeTransactions).values({
          title,
          category: String(payload.category ?? "Общее").trim() || "Общее",
          kind: payload.kind === "income" ? "income" : "expense",
          amount: Math.round(amount),
          dateKey: String(payload.dateKey ?? todayKey),
        });
      }
      break;
    }

    case "delete_transaction": {
      const id = Number(payload.id);
      if (id) {
        await db.delete(financeTransactions).where(eq(financeTransactions.id, id));
      }
      break;
    }
  }

  return getUkladSnapshot();
}
