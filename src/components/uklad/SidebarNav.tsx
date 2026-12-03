"use client";

import React from "react";
import {
  BookOpen,
  BrainCircuit,
  Briefcase,
  CalendarCheck2,
  Compass,
  Home,
  Inbox,
  Menu,
  Moon,
  Pause,
  Play,
  PlusCircle,
  Sparkles,
  Sun,
  Sunset,
  Wallet,
  X,
  Check,
} from "lucide-react";
import type { UkladSection, UkladTheme } from "@/lib/uklad-types";

interface FocusTimerState {
  active: boolean;
  paused: boolean;
  secondsLeft: number;
  taskId: number | null;
  taskTitle: string;
}

interface SidebarNavProps {
  activeSection: UkladSection;
  onSelectSection: (section: UkladSection) => void;
  theme: UkladTheme;
  onChangeTheme: (theme: UkladTheme) => void;
  onOpenQuickCapture: () => void;
  counts: {
    inbox: number;
    todayOpen: number;
    activeProjects: number;
    notes: number;
    unpaidBills: number;
    homeToday: number;
  };
  focusTimer: FocusTimerState;
  onTogglePauseFocus: () => void;
  onStopFocus: () => void;
  onFinishFocusTask: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SidebarNav({
  activeSection,
  onSelectSection,
  theme,
  onChangeTheme,
  onOpenQuickCapture,
  counts,
  focusTimer,
  onTogglePauseFocus,
  onStopFocus,
  onFinishFocusTask,
  mobileOpen,
  setMobileOpen,
}: SidebarNavProps) {
  const groups: {
    label: string;
    items: {
      id: UkladSection;
      title: string;
      badge?: number;
      urgentBadge?: boolean;
      icon: React.ElementType;
    }[];
  }[] = [
    {
      label: "Фокус дня",
      items: [
        { id: "today", title: "Сегодня", badge: counts.todayOpen || undefined, icon: Compass },
        {
          id: "inbox",
          title: "Входящие",
          badge: counts.inbox || undefined,
          urgentBadge: counts.inbox > 0,
          icon: Inbox,
        },
        { id: "planner", title: "Планер", icon: CalendarCheck2 },
      ],
    },
    {
      label: "Действие",
      items: [
        {
          id: "work",
          title: "Работа и проекты",
          badge: counts.activeProjects || undefined,
          icon: Briefcase,
        },
      ],
    },
    {
      label: "Второй мозг",
      items: [
        {
          id: "brain",
          title: "База знаний",
          badge: counts.notes || undefined,
          icon: BrainCircuit,
        },
        { id: "library", title: "Библиотека", icon: BookOpen },
      ],
    },
    {
      label: "Опора жизни",
      items: [
        {
          id: "household",
          title: "Быт и покупки",
          badge: counts.homeToday || undefined,
          icon: Home,
        },
        {
          id: "finance",
          title: "Финансы",
          badge: counts.unpaidBills || undefined,
          icon: Wallet,
        },
      ],
    },
  ];

  const handleNav = (id: UkladSection) => {
    onSelectSection(id);
    setMobileOpen(false);
  };

  const navContent = (
    <div
      className="flex h-full flex-col justify-between p-4"
      style={{
        backgroundColor: "var(--bg-sidebar)",
        borderRight: "1px solid var(--border-subtle)",
      }}
    >
      <div className="space-y-5 overflow-y-auto pr-0.5">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-1.5 pt-1">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-fg)",
                }}
              >
                У
              </span>
              <div>
                <div className="text-[15px] font-bold tracking-tight">Уклад жизни</div>
                <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                  Личная ОС · Второй мозг
                </div>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 lg:hidden"
            aria-label="Закрыть меню"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Universal Brain Dump Button */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onOpenQuickCapture();
          }}
          className="uklad-btn-primary flex w-full items-center justify-between px-3.5 py-2.5 text-sm shadow-sm"
        >
          <span className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span>Разгрузить голову</span>
          </span>
          <kbd className="rounded bg-black/15 px-1.5 py-0.5 text-[11px] font-medium opacity-90">
            ⌘K
          </kbd>
        </button>

        {/* Persistent Active Focus Session Widget */}
        {focusTimer.active && (
          <div
            className="rounded-2xl p-3.5"
            style={{
              backgroundColor: "var(--accent-soft)",
              border: "1px solid var(--border-strong)",
            }}
          >
            <div
              className="text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--accent-ink)" }}
            >
              Сейчас в фокусе
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums">
              {formatClock(focusTimer.secondsLeft)}
            </div>
            <p
              className="mt-0.5 line-clamp-2 text-xs leading-snug"
              style={{ color: "var(--ink-secondary)" }}
            >
              {focusTimer.taskTitle || "Спокойная фокус-сессия"}
            </p>
            <div className="mt-2.5 flex items-center gap-1.5">
              {focusTimer.taskId && (
                <button
                  type="button"
                  onClick={onFinishFocusTask}
                  className="uklad-btn-primary flex flex-1 items-center justify-center gap-1 px-2.5 py-1.5 text-xs"
                >
                  <Check className="h-3.5 w-3.5" /> Готово
                </button>
              )}
              <button
                type="button"
                onClick={onTogglePauseFocus}
                className="uklad-btn-secondary flex items-center justify-center px-2.5 py-1.5 text-xs"
                title={focusTimer.paused ? "Продолжить" : "Пауза"}
              >
                {focusTimer.paused ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onStopFocus}
                className="uklad-btn-secondary flex items-center justify-center px-2.5 py-1.5 text-xs"
                title="Остановить таймер"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav aria-label="Навигация Уклада" className="space-y-4">
          {groups.map((group) => (
            <div key={group.label}>
              <div
                className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: "var(--ink-muted)" }}
              >
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      aria-current={active ? "page" : undefined}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[14px] transition"
                      style={{
                        backgroundColor: active ? "var(--bg-raised)" : "transparent",
                        color: active ? "var(--accent-ink)" : "var(--ink-secondary)",
                        fontWeight: active ? 600 : 500,
                        border: active
                          ? "1px solid var(--border-subtle)"
                          : "1px solid transparent",
                      }}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                            item.urgentBadge ? "uklad-badge-warm" : "uklad-badge"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* UX Audit Reference Link */}
          <div className="pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
            <button
              type="button"
              onClick={() => handleNav("audit")}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition"
              style={{
                backgroundColor: activeSection === "audit" ? "var(--bg-raised)" : "transparent",
                color:
                  activeSection === "audit" ? "var(--accent-ink)" : "var(--ink-muted)",
                fontWeight: activeSection === "audit" ? 600 : 500,
              }}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span className="truncate">UX-разбор: Было → Стало</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Footer Theme Switcher */}
      <div className="pt-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
        <div
          className="mb-1.5 px-1 text-xs font-medium"
          style={{ color: "var(--ink-muted)" }}
        >
          Освещение экрана
        </div>
        <div
          className="grid grid-cols-3 gap-1 rounded-xl p-1"
          style={{ backgroundColor: "var(--bg-subtle)" }}
        >
          {(
            [
              { id: "day", label: "День", icon: Sun },
              { id: "evening", label: "Вечер", icon: Sunset },
              { id: "night", label: "Ночь", icon: Moon },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const selected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className="flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition"
                style={{
                  backgroundColor: selected ? "var(--bg-raised)" : "transparent",
                  color: selected ? "var(--ink-primary)" : "var(--ink-muted)",
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Header */}
      <header
        className="flex items-center justify-between px-4 py-3 lg:hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="uklad-btn-secondary p-2"
            aria-label="Открыть меню разделов"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-base font-bold">Уклад жизни</span>
        </div>
        <button
          type="button"
          onClick={onOpenQuickCapture}
          className="uklad-btn-primary flex items-center gap-1.5 px-3 py-2 text-xs"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Записать</span>
        </button>
      </header>

      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[264px] shrink-0 lg:block">{navContent}</aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-[280px] max-w-[85vw]">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
