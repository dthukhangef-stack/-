"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Sparkles,
} from "lucide-react";
import type { UkladSection } from "@/lib/uklad-types";

export function UxAuditView({
  onNavigate,
}: {
  onNavigate: (section: UkladSection) => void;
}) {
  const objectiveIssues: {
    area: string;
    before: string;
    after: string;
    targetSection: UkladSection;
    targetLabel: string;
  }[] = [
    {
      area: "1. Главная страница («Сегодня» / HubView)",
      before:
        "Называлась «Сегодня», но работала как промо-лендинг: гигантский заголовок УКЛАД ЖИЗНИ (108px), карточка книги на 62% первого экрана, всего одна задача и сетка из 7 карточек-порталов. Утром невозможно за 5 секунд понять картину дня и работы.",
      after:
        "Превращена в спокойный Пульт дня: строка мгновенной выгрузки из головы в 1 клик, ориентир дня, правило Топ-3 главных шагов, пульс рабочих проектов с якорями контекста и быт/счета на сегодня. Витрина разделов убрана.",
      targetSection: "today",
      targetLabel: "Посмотреть «Сегодня»",
    },
    {
      area: "2. Навигация и размывание Второго мозга (GlobalNav)",
      before:
        "Плоская сетка из 8 однотипных кнопок сверху. Заметки и смыслы разорваны между тремя разделами («Интересы», «Обучение», «Рефлексия»), названия в меню и на главной не совпадали («Интересы» vs «База знаний»), а у «Быта» стояла иконка пульса сердца.",
      after:
        "Левое сгруппированное меню из 4 понятных контуров: Фокус дня, Действие, Второй мозг, Опора жизни. Все заметки, рабочие чек-листы, конспекты и рефлексия сведены в единый Второй мозг с фильтрами и общим графом связей.",
      targetSection: "brain",
      targetLabel: "Открыть Второй мозг",
    },
    {
      area: "3. Выбивание из контекста при быстрой записи (QuickCaptureModal)",
      before:
        "Кнопка «Записать» заставляла сразу выбирать категорию и после сохранения вызывала onNavigate(...), выбрасывая человека с экрана книги или задачи в другой раздел.",
      after:
        "Добавлен полноценный буфер «Входящие» и окно ⌘K, которое сохраняет мысль за 2 секунды без обязательных полей и оставляет вас на том же экране.",
      targetSection: "inbox",
      targetLabel: "Открыть Входящие",
    },
    {
      area: "4. Пропасть между заметками и мелкими шагами — не было «Работы»",
      before:
        "Отсутствовала сущность Проекта: рабочие задачи теряли контекст, не было описания цели, критерия готовности (Definition of Done), этапов выполнения и якоря «на чём я вчера остановился».",
      after:
        "Добавлен полноценный раздел «Работа и проекты»: паспорт проекта с образом результата, этапы (вехи), доска задач (К выполнению / В работе / Ждёт / Готово), «Якорь возврата в контекст» и привязанные заметки Второго мозга.",
      targetSection: "work",
      targetLabel: "Открыть Работу и проекты",
    },
    {
      area: "5. Перегруженность и читаемость Планера (PlannerApp)",
      before:
        "Шаги хранились только в localStorage отдельно от БД. Форма создания требовала 10 полей и жёстко обязывала указывать дату + время (09:00), включая неработающий канал Telegram. Обилие текста 9–10px и склеенная лента всех сроков подряд.",
      after:
        "Все задачи в единой БД PostgreSQL. Создание шага — в 1 строку по Enter (время необязательно, есть бэклог без даты). Разделены Топ-3 дня и поток по энергии («Лёгкий шаг» спасает вечером). Базовый шрифт задач 16px, подписи ≥ 12px.",
      targetSection: "planner",
      targetLabel: "Открыть Планер",
    },
  ];

  const tasteItems = [
    {
      title: "Природная бумажно-шалфейная палитра и 3 режима освещения (День / Вечер / Ночь)",
      verdict:
        "Это удачное вкусовое и атмосферное решение — спокойные книжные тона снижают зрительную усталость. Мы бережно сохранили саму идею трёх тем, но убрали CSS-костыль .legacy-light-skin из сотен переопределений и выровняли контраст текста.",
    },
    {
      title: "Геймификация («+10 искр», уровни «🌱 Первый шаг → 🌳 Большой маршрут»)",
      verdict:
        "Дело личного вкуса: одним людям игровые очки дают дофамин, других отвлекают или кажутся искусственными. Мы заменили баллы на спокойные честные метрики (закрытые шаги сегодня, завершённые фокус-сессии и реальный % готовности проектов).",
    },
    {
      title: "Чтение художественных книг прямо внутри системы жизни",
      verdict:
        "Вкусовая привычка: кто-то читает с электронной книги, а кто-то любит держать тексты и конспекты в одном окне. Поэтому Библиотека сохранена и связана со Вторым мозгом, но убрана с главного места на экране «Сегодня».",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-4 py-6 sm:px-8 sm:py-8">
      <header>
        <div
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--accent-ink)" }}
        >
          <Sparkles className="h-4 w-4" />
          <span>Независимый продуктовый и UX-аудит репозитория lifeuklad</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Что мешало разгрузить голову, а что — просто вопрос вкуса
        </h1>
        <p className="mt-1.5 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
          Разбор исходного проекта с точки зрения когнитивной нагрузки, закона Хика, читаемости и концепции «Личной ОС со Вторым мозгом».
        </p>
      </header>

      {/* Objective Usability Bugs & Fixes */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className="h-5 w-5"
            style={{ color: "var(--warm-ink)" }}
          />
          <h2 className="text-lg font-bold">
            Конкретные проблемы удобства (объективный UX, не вкусовщина)
          </h2>
        </div>

        <div className="space-y-3.5">
          {objectiveIssues.map((item) => (
            <article key={item.area} className="uklad-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold">{item.area}</h3>
                <button
                  type="button"
                  onClick={() => onNavigate(item.targetSection)}
                  className="uklad-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  <span>{item.targetLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div
                  className="rounded-xl p-3.5 text-sm leading-relaxed"
                  style={{ backgroundColor: "var(--bg-subtle)" }}
                >
                  <div
                    className="mb-1 text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    Как было в исходном репозитории
                  </div>
                  {item.before}
                </div>

                <div
                  className="rounded-xl p-3.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--ink-primary)",
                  }}
                >
                  <div
                    className="mb-1 flex items-center gap-1 text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--accent-ink)" }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Как решено в Укладе 2.0</span>
                  </div>
                  {item.after}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Personal Taste Preferences */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="h-5 w-5" style={{ color: "var(--accent-ink)" }} />
          <h2 className="text-lg font-bold">
            Личные вкусовые предпочтения (отделены от UX-ошибок)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {tasteItems.map((t) => (
            <div key={t.title} className="uklad-card p-5">
              <h3 className="text-[15px] font-bold leading-snug">{t.title}</h3>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--ink-secondary)" }}
              >
                {t.verdict}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
