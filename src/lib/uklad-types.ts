export type UkladTheme = "day" | "evening" | "night";

export type UkladSection =
  | "today"
  | "inbox"
  | "planner"
  | "work"
  | "brain"
  | "library"
  | "household"
  | "finance"
  | "audit";

export type InboxHint = "work" | "task" | "thought" | "home";

export interface InboxItemDto {
  id: number;
  text: string;
  contextHint: InboxHint;
  processed: boolean;
  createdAt: string;
}

export type ProjectStatus = "active" | "planning" | "paused" | "completed";
export type ProjectPriority = "high" | "medium" | "calm";
export type ProjectAccent = "emerald" | "amber" | "sky" | "violet" | "rose";

export interface MilestoneDto {
  id: number;
  projectId: number;
  title: string;
  done: boolean;
  sortOrder: number;
}

export interface WorkProjectDto {
  id: number;
  title: string;
  areaLabel: string;
  summary: string;
  outcome: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  deadline: string | null;
  nextStepHint: string;
  accent: ProjectAccent;
  createdAt: string;
}

export type TaskStatus = "todo" | "in_progress" | "waiting" | "done";
export type TaskDomain = "work" | "personal" | "home" | "learning";
export type TaskEnergy = "deep" | "steady" | "light";

export interface TaskDto {
  id: number;
  title: string;
  notes: string;
  status: TaskStatus;
  domain: TaskDomain;
  projectId: number | null;
  linkedNoteId: number | null;
  linkedBookId: number | null;
  scheduledDate: string | null;
  scheduledTime: string | null;
  estimateMinutes: number | null;
  energy: TaskEnergy;
  isTopFocus: boolean;
  completedAt: string | null;
  createdAt: string;
}

export type NoteKind = "atomic" | "work_doc" | "reflection" | "learning";

export interface KnowledgeNoteDto {
  id: number;
  title: string;
  kind: NoteKind;
  summary: string;
  content: string;
  tags: string[];
  projectId: number | null;
  sourceBookId: number | null;
  relatedNoteIds: number[];
  pinned: boolean;
  updatedAt: string;
}

export interface BookChapterDto {
  title: string;
  paragraphs: string[];
}

export interface BookDto {
  id: number;
  slug: string;
  title: string;
  author: string;
  subtitle: string;
  status: "reading" | "planned" | "finished";
  tags: string[];
  chapters: BookChapterDto[];
  currentChapter: number;
  currentParagraph: number;
  progressPct: number;
}

export interface BookHighlightDto {
  id: number;
  bookId: number;
  chapterIndex: number;
  paragraphIndex: number;
  quote: string;
  comment: string;
  color: string;
  createdAt: string;
}

export interface HouseholdItemDto {
  id: number;
  kind: "chore" | "shopping";
  title: string;
  roomOrCategory: string;
  cadenceLabel: string;
  dueToday: boolean;
  done: boolean;
  createdAt: string;
}

export interface FinanceBillDto {
  id: number;
  title: string;
  category: string;
  amount: number;
  dueDayLabel: string;
  paidThisMonth: boolean;
}

export interface FinanceTransactionDto {
  id: number;
  title: string;
  category: string;
  kind: "income" | "expense";
  amount: number;
  dateKey: string;
  createdAt: string;
}

export interface UkladSnapshot {
  todayKey: string;
  dailyIntention: string;
  focusSessionsCount: number;
  reserveGoal: number;
  inbox: InboxItemDto[];
  projects: WorkProjectDto[];
  milestones: MilestoneDto[];
  tasks: TaskDto[];
  notes: KnowledgeNoteDto[];
  books: BookDto[];
  highlights: BookHighlightDto[];
  household: HouseholdItemDto[];
  bills: FinanceBillDto[];
  transactions: FinanceTransactionDto[];
}
