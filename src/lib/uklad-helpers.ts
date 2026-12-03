import type {
  MilestoneDto,
  NoteKind,
  ProjectAccent,
  ProjectPriority,
  ProjectStatus,
  TaskDto,
  TaskEnergy,
  TaskStatus,
} from "./uklad-types";

export function formatRuDate(dateKey: string | null | undefined, todayKey?: string): string {
  if (!dateKey) return "Без жёсткой даты";
  if (todayKey && dateKey === todayKey) return "Сегодня";
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    weekday: "short",
  });
}

export function formatFullRuDay(dateKey: string): string {
  const parts = dateKey.split("-").map(Number);
  if (parts.length !== 3) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export function addDaysKey(baseKey: string, deltaDays: number): string {
  const [y, m, d] = baseKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, "0");
  const rd = String(dt.getDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}

export const ENERGY_META: Record<
  TaskEnergy,
  { label: string; short: string; hint: string }
> = {
  deep: {
    label: "Глубокий фокус",
    short: "Глубокий",
    hint: "Нужна ясная голова и тишина",
  },
  steady: {
    label: "Ровный темп",
    short: "Ровный",
    hint: "Спокойная рабочая задача",
  },
  light: {
    label: "Лёгкий шаг",
    short: "Лёгкий",
    hint: "Подойдёт даже при усталости",
  },
};

export const TASK_STATUS_META: Record<TaskStatus, { label: string }> = {
  todo: { label: "К выполнению" },
  in_progress: { label: "В работе" },
  waiting: { label: "Ждёт ответа / ревью" },
  done: { label: "Готово" },
};

export const PROJECT_STATUS_META: Record<ProjectStatus, { label: string }> = {
  active: { label: "В фокусе" },
  planning: { label: "Планирование" },
  paused: { label: "На паузе" },
  completed: { label: "Завершён" },
};

export const PROJECT_PRIORITY_META: Record<ProjectPriority, { label: string }> = {
  high: { label: "Высокий приоритет" },
  medium: { label: "Рабочий ритм" },
  calm: { label: "Фоновое развитие" },
};

export const NOTE_KIND_META: Record<
  NoteKind,
  { label: string; description: string }
> = {
  work_doc: {
    label: "Рабочий документ / чек-лист",
    description: "Опора для проектов, релизов и решений",
  },
  atomic: {
    label: "Атомарная мысль",
    description: "Короткий принцип или идея на будущее",
  },
  learning: {
    label: "Конспект обучения",
    description: "Выжимка из книги, лекции или практики",
  },
  reflection: {
    label: "Рефлексия и наблюдения",
    description: "Заметки о состоянии, энергии и выводах",
  },
};

export function getAccentDotColor(accent: ProjectAccent): string {
  switch (accent) {
    case "amber":
      return "#c87d1a";
    case "sky":
      return "#24729f";
    case "violet":
      return "#6d50a8";
    case "rose":
      return "#b44358";
    default:
      return "#1f6f58";
  }
}

export function computeProjectProgress(
  projectId: number,
  milestones: MilestoneDto[],
  tasks: TaskDto[],
): {
  pct: number;
  doneTasks: number;
  totalTasks: number;
  doneMilestones: number;
  totalMilestones: number;
} {
  const pm = milestones.filter((m) => m.projectId === projectId);
  const pt = tasks.filter((t) => t.projectId === projectId);
  const doneMilestones = pm.filter((m) => m.done).length;
  const doneTasks = pt.filter((t) => t.status === "done").length;
  const totalUnits = pm.length + pt.length;
  const doneUnits = doneMilestones + doneTasks;
  const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

  return {
    pct,
    doneTasks,
    totalTasks: pt.length,
    doneMilestones,
    totalMilestones: pm.length,
  };
}
