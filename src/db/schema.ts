import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const systemMeta = pgTable("system_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const inboxItems = pgTable("inbox_items", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  contextHint: text("context_hint").notNull().default("thought"), // 'work' | 'task' | 'thought' | 'home'
  processed: boolean("processed").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const workProjects = pgTable("work_projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  areaLabel: text("area_label").notNull().default("Продукт"),
  summary: text("summary").notNull(),
  outcome: text("outcome").notNull().default(""),
  status: text("status").notNull().default("active"), // 'active' | 'planning' | 'paused' | 'completed'
  priority: text("priority").notNull().default("high"), // 'high' | 'medium' | 'calm'
  deadline: text("deadline"),
  nextStepHint: text("next_step_hint").notNull().default(""),
  accent: text("accent").notNull().default("emerald"), // 'emerald' | 'amber' | 'sky' | 'violet' | 'rose'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projectMilestones = pgTable("project_milestones", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  title: text("title").notNull(),
  done: boolean("done").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  notes: text("notes").notNull().default(""),
  status: text("status").notNull().default("todo"), // 'todo' | 'in_progress' | 'waiting' | 'done'
  domain: text("domain").notNull().default("work"), // 'work' | 'personal' | 'home' | 'learning'
  projectId: integer("project_id"),
  linkedNoteId: integer("linked_note_id"),
  linkedBookId: integer("linked_book_id"),
  scheduledDate: text("scheduled_date"), // YYYY-MM-DD or null (Backlog)
  scheduledTime: text("scheduled_time"), // HH:MM or null (optional!)
  estimateMinutes: integer("estimate_minutes"),
  energy: text("energy").notNull().default("steady"), // 'deep' | 'steady' | 'light'
  isTopFocus: boolean("is_top_focus").notNull().default(false),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const knowledgeNotes = pgTable("knowledge_notes", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  kind: text("kind").notNull().default("atomic"), // 'atomic' | 'work_doc' | 'reflection' | 'learning'
  summary: text("summary").notNull().default(""),
  content: text("content").notNull(),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  projectId: integer("project_id"),
  sourceBookId: integer("source_book_id"),
  relatedNoteIds: jsonb("related_note_ids").$type<number[]>().notNull().default([]),
  pinned: boolean("pinned").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type BookChapter = {
  title: string;
  paragraphs: string[];
};

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  author: text("author").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  status: text("status").notNull().default("reading"), // 'reading' | 'planned' | 'finished'
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  chapters: jsonb("chapters").$type<BookChapter[]>().notNull().default([]),
  currentChapter: integer("current_chapter").notNull().default(0),
  currentParagraph: integer("current_paragraph").notNull().default(0),
  progressPct: integer("progress_pct").notNull().default(0),
});

export const bookHighlights = pgTable("book_highlights", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id").notNull(),
  chapterIndex: integer("chapter_index").notNull().default(0),
  paragraphIndex: integer("paragraph_index").notNull().default(0),
  quote: text("quote").notNull(),
  comment: text("comment").notNull().default(""),
  color: text("color").notNull().default("amber"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const householdItems = pgTable("household_items", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull().default("chore"), // 'chore' | 'shopping'
  title: text("title").notNull(),
  roomOrCategory: text("room_or_category").notNull().default("Дом"),
  cadenceLabel: text("cadence_label").notNull().default(""),
  dueToday: boolean("due_today").notNull().default(false),
  done: boolean("done").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const financeBills = pgTable("finance_bills", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull().default("Обязательное"),
  amount: integer("amount").notNull(),
  dueDayLabel: text("due_day_label").notNull(),
  paidThisMonth: boolean("paid_this_month").notNull().default(false),
});

export const financeTransactions = pgTable("finance_transactions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  kind: text("kind").notNull().default("expense"), // 'income' | 'expense'
  amount: integer("amount").notNull(),
  dateKey: text("date_key").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
