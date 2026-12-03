import { eq, sql } from "drizzle-orm";
import { db } from "./index";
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
} from "./schema";

export function localDateKey(offsetDays = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

let bootstrapPromise: Promise<void> | null = null;

export async function ensureDatabaseReady(): Promise<void> {
  if (!bootstrapPromise) {
    bootstrapPromise = runBootstrap().catch((err) => {
      bootstrapPromise = null;
      throw err;
    });
  }
  await bootstrapPromise;
}

async function runBootstrap(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS system_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS inbox_items (
      id SERIAL PRIMARY KEY,
      text TEXT NOT NULL,
      context_hint TEXT NOT NULL DEFAULT 'thought',
      processed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS work_projects (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      area_label TEXT NOT NULL DEFAULT 'Продукт',
      summary TEXT NOT NULL,
      outcome TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      priority TEXT NOT NULL DEFAULT 'high',
      deadline TEXT,
      next_step_hint TEXT NOT NULL DEFAULT '',
      accent TEXT NOT NULL DEFAULT 'emerald',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS project_milestones (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      done BOOLEAN NOT NULL DEFAULT FALSE,
      sort_order INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'todo',
      domain TEXT NOT NULL DEFAULT 'work',
      project_id INTEGER,
      linked_note_id INTEGER,
      linked_book_id INTEGER,
      scheduled_date TEXT,
      scheduled_time TEXT,
      estimate_minutes INTEGER,
      energy TEXT NOT NULL DEFAULT 'steady',
      is_top_focus BOOLEAN NOT NULL DEFAULT FALSE,
      completed_at TIMESTAMP,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS knowledge_notes (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'atomic',
      summary TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      project_id INTEGER,
      source_book_id INTEGER,
      related_note_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
      pinned BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS books (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'reading',
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
      current_chapter INTEGER NOT NULL DEFAULT 0,
      current_paragraph INTEGER NOT NULL DEFAULT 0,
      progress_pct INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS book_highlights (
      id SERIAL PRIMARY KEY,
      book_id INTEGER NOT NULL,
      chapter_index INTEGER NOT NULL DEFAULT 0,
      paragraph_index INTEGER NOT NULL DEFAULT 0,
      quote TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT 'amber',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS household_items (
      id SERIAL PRIMARY KEY,
      kind TEXT NOT NULL DEFAULT 'chore',
      title TEXT NOT NULL,
      room_or_category TEXT NOT NULL DEFAULT 'Дом',
      cadence_label TEXT NOT NULL DEFAULT '',
      due_today BOOLEAN NOT NULL DEFAULT FALSE,
      done BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS finance_bills (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Обязательное',
      amount INTEGER NOT NULL,
      due_day_label TEXT NOT NULL,
      paid_this_month BOOLEAN NOT NULL DEFAULT FALSE
    );
    CREATE TABLE IF NOT EXISTS finance_transactions (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'expense',
      amount INTEGER NOT NULL,
      date_key TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  const existingSeed = await db
    .select()
    .from(systemMeta)
    .where(eq(systemMeta.key, "seeded_uklad_v2"));

  if (existingSeed.length > 0) {
    return;
  }

  const today = localDateKey(0);
  const yesterday = localDateKey(-1);
  const tomorrow = localDateKey(1);
  const inThreeDays = localDateKey(3);
  const inTenDays = localDateKey(10);
  const inTwentyDays = localDateKey(20);

  // 1. Books (Reader)
  const insertedBooks = await db
    .insert(books)
    .values([
      {
        slug: "deep-work",
        title: "Глубокая работа",
        author: "Кэл Ньюпорт",
        subtitle: "Конспект о защите внимания и завершении рабочих циклов",
        status: "reading",
        tags: ["фокус", "работа", "ритуалы"],
        currentChapter: 0,
        currentParagraph: 1,
        progressPct: 62,
        chapters: [
          {
            title: "1. Защищённое окно внимания",
            paragraphs: [
              "Глубокая работа начинается не с вдохновения, а с защищённого временного окна и ясного образа результата к концу сессии.",
              "Короткие переключения между мессенджером и задачей кажутся безобидными, но каждое из них оставляет «остаток внимания» — мозг ещё десять минут додумывает предыдущий контекст.",
              "Чтобы не держать всё в голове, перед закрытием ноутбука нужно зафиксировать один конкретный следующий шаг: с какого файла, абзаца или вопроса ты начнёшь завтра.",
            ],
          },
          {
            title: "2. Ритуал завершения рабочего дня",
            paragraphs: [
              "Вечерняя тревога возникает тогда, когда незавершённые проекты продолжают крутиться в фоновой памяти как открытые вкладки браузера.",
              "Короткая проверка Входящих и перенос дел на конкретный день дают мозгу сигнал безопасности: ничего не потеряно, можно отдыхать.",
            ],
          },
        ],
      },
      {
        slug: "atomic-habits",
        title: "Атомные привычки",
        author: "Джеймс Клир",
        subtitle: "Краткий конспект о среде, трении и малых шагах",
        status: "reading",
        tags: ["привычки", "система", "среда"],
        currentChapter: 0,
        currentParagraph: 2,
        progressPct: 48,
        chapters: [
          {
            title: "1. Система важнее силы воли",
            paragraphs: [
              "Мы не поднимаемся до уровня своих целей — мы падаем до уровня своих систем и удобства среды.",
              "Если фиксация мысли требует открыть три меню и заполнить восемь обязательных полей, мозг отложит её «на потом» и забудет через минуту.",
              "Уменьши первый шаг до двух минут: не «написать весь отчёт», а «открыть заметку и выписать три буллита с цифрами».",
            ],
          },
          {
            title: "2. Заметный сигнал старта",
            paragraphs: [
              "Хорошая среда подсказывает следующее действие без напоминаний: список из трёх главных дел на экране работает лучше, чем полотно из тридцати равнозначных задач.",
            ],
          },
        ],
      },
      {
        slug: "design-of-everyday-things",
        title: "Дизайн привычных вещей",
        author: "Дональд Норман",
        subtitle: "Конспект о понятных действиях и обратной связи",
        status: "planned",
        tags: ["UX", "интерфейсы", "ясность"],
        currentChapter: 0,
        currentParagraph: 0,
        progressPct: 25,
        chapters: [
          {
            title: "1. Очевидность следующего шага",
            paragraphs: [
              "Понятный интерфейс сам отвечает на три вопроса: где я нахожусь, какое главное действие доступно прямо сейчас и что изменилось после нажатия.",
              "Когда все элементы экрана кричат одинаково громко, внимание человека блокируется. Иерархия — это забота о чужом ресурсе.",
            ],
          },
        ],
      },
      {
        slug: "thinking-fast-and-slow",
        title: "Думай медленно… решай быстро",
        author: "Даниэль Канеман",
        subtitle: "Ловушки планирования и проверка гипотез",
        status: "finished",
        tags: ["мышление", "оценка сроков", "решения"],
        currentChapter: 0,
        currentParagraph: 0,
        progressPct: 100,
        chapters: [
          {
            title: "1. Ошибка планирования",
            paragraphs: [
              "Планируя проект, мы почти всегда оцениваем идеальный сценарий без правок, согласований и усталости.",
              "Лекарство от ошибки планирования — опереться на базовую частоту: вспомнить, сколько реально заняла похожая задача в прошлый раз, и заложить буфер.",
            ],
          },
        ],
      },
    ])
    .returning();

  const deepWorkBook = insertedBooks[0];
  const habitsBook = insertedBooks[1];
  const normanBook = insertedBooks[2];
  const kahnemanBook = insertedBooks[3];

  await db.insert(bookHighlights).values([
    {
      bookId: deepWorkBook.id,
      chapterIndex: 0,
      paragraphIndex: 2,
      quote:
        "Перед закрытием ноутбука нужно зафиксировать один конкретный следующий шаг: с какого файла, абзаца или вопроса ты начнёшь завтра.",
      comment: "Основа поля «Якорь возврата в контекст» в разделе Работа.",
      color: "emerald",
    },
    {
      bookId: habitsBook.id,
      chapterIndex: 0,
      paragraphIndex: 0,
      quote: "Мы не поднимаемся до уровня своих целей — мы падаем до уровня своих систем и удобства среды.",
      comment: "Главная причина, почему захват мыслей обязан быть в 1 клик.",
      color: "amber",
    },
    {
      bookId: normanBook.id,
      chapterIndex: 0,
      paragraphIndex: 0,
      quote: "Понятный интерфейс сам отвечает на три вопроса: где я нахожусь, какое главное действие доступно прямо сейчас и что изменилось.",
      comment: "Критерий проверки экранов «Сегодня» и «Планер».",
      color: "sky",
    },
  ]);

  // 2. Work Projects
  const insertedProjects = await db
    .insert(workProjects)
    .values([
      {
        title: "Перезапуск клиентского кабинета v2.4",
        areaLabel: "Продукт · Основная работа",
        summary:
          "Упрощаем онбординг и экран сводки для пользователей: убираем лишние шаги анкеты, выносим статус заказа и оплату на первый экран.",
        outcome:
          "Новый кабинет выкачен на 100% пользователей, время первого целевого действия ≤ 90 сек, критических багов в оплате — 0.",
        status: "active",
        priority: "high",
        deadline: inTenDays,
        nextStepHint:
          "Проверить пустые состояния и текст ошибки при таймауте оплаты (файл CheckoutEmptyState), затем передать сборку на ревью.",
        accent: "emerald",
      },
      {
        title: "Единая дизайн-система и читаемость экранов",
        areaLabel: "Инфраструктура · UX",
        summary:
          "Сводим разрозненные карточки, отступы и шрифты в единые токены, чтобы убрать визуальный шум и мелкие нечитаемые подписи.",
        outcome:
          "Все ключевые модули используют единую типографику (базовый текст 15–16px, подписи не мельче 12px) и корректно работают в 3 темах.",
        status: "active",
        priority: "medium",
        deadline: inTwentyDays,
        nextStepHint:
          "Сверить контрастность карточек задач и статусов в ночной и вечерней теме.",
        accent: "sky",
      },
      {
        title: "Итоги квартала и фокус-план команды на Q3",
        areaLabel: "Управление · Стратегия",
        summary:
          "Короткий честный документ без воды: какие 3 направления дали результат, что ставим на паузу и как распределяем нагрузку.",
        outcome:
          "Согласованный двухстраничный план с понятными границами ответственности и запасом времени 20% на непредвиденные задачи.",
        status: "planning",
        priority: "high",
        deadline: inThreeDays,
        nextStepHint:
          "Выписать 3 завершённых релиза и прикинуть реалистичную ёмкость команды с учётом отпусков.",
        accent: "amber",
      },
      {
        title: "Личная система «Уклад 2.0» и Второй мозг",
        areaLabel: "Личная эффективность",
        summary:
          "Настройка спокойного рабочего контура: единый инбокс, связка проектов с заметками и еженедельная разгрузка головы.",
        outcome:
          "Ни одна рабочая договорённость или бытовая мелочь не держится в голове — всё попадает во Входящие и разбирается за 5 минут.",
        status: "active",
        priority: "calm",
        deadline: null,
        nextStepHint:
          "Провести вечерний разбор 4 записей во «Входящих» и выбрать 3 главных шага на завтра.",
        accent: "violet",
      },
    ])
    .returning();

  const pCabinet = insertedProjects[0];
  const pDesign = insertedProjects[1];
  const pQuarter = insertedProjects[2];
  const pUklad = insertedProjects[3];

  await db.insert(projectMilestones).values([
    { projectId: pCabinet.id, title: "Карта пользовательского пути и удаление 4 лишних полей", done: true, sortOrder: 1 },
    { projectId: pCabinet.id, title: "Сборка нового экрана сводки и быстрых действий", done: true, sortOrder: 2 },
    { projectId: pCabinet.id, title: "Проверка пустых состояний, ошибок сети и крайних кейсов оплаты", done: false, sortOrder: 3 },
    { projectId: pCabinet.id, title: "Раскатка на 20% аудитории и замер метрик", done: false, sortOrder: 4 },

    { projectId: pDesign.id, title: "Утвердить спокойную палитру День / Вечер / Ночь", done: true, sortOrder: 1 },
    { projectId: pDesign.id, title: "Убрать мелкие бейджи 9–10px и выровнять сетку карточек", done: false, sortOrder: 2 },
    { projectId: pDesign.id, title: "Описать правила компонентов в заметке Второго мозга", done: false, sortOrder: 3 },

    { projectId: pQuarter.id, title: "Собрать фактические метрики по закрытым задачам", done: true, sortOrder: 1 },
    { projectId: pQuarter.id, title: "Сформулировать 3 ключевых проекта и стоп-лист", done: false, sortOrder: 2 },
    { projectId: pQuarter.id, title: "Провести 25-минутную синхронизацию с командой", done: false, sortOrder: 3 },

    { projectId: pUklad.id, title: "Единый быстрый сброс мыслей без потери текущего экрана", done: true, sortOrder: 1 },
    { projectId: pUklad.id, title: "Связать рабочие проекты, задачи и заметки Второго мозга", done: true, sortOrder: 2 },
    { projectId: pUklad.id, title: "Закрепить пятничный 10-минутный обзор системы", done: false, sortOrder: 3 },
  ]);

  // 3. Second Brain Notes (knowledge_notes)
  const insertedNotes = await db
    .insert(knowledgeNotes)
    .values([
      {
        title: "Правило «Якоря контекста» перед завершением работы",
        kind: "work_doc",
        summary: "Никогда не закрывай проект на размытом месте — оставь себе из будущего одну строчку со следующим физическим действием.",
        content:
          "Когда тяжело держать всё в голове, самое дорогое усилие утром — заново вспоминать, на чём ты остановился вчера и почему код или документ выглядит именно так.\n\nРабочее правило:\n1. За 3 минуты до конца фокус-сессии запиши в поле проекта «Следующий шаг / Якорь контекста» конкретику: какой блок доделать, кому написать или какой крайний случай проверить.\n2. На следующий день не нужно заново обдумывать весь проект — просто прочитай якорь и начни с него.",
        tags: ["работа", "фокус", "второй мозг", "ритуалы"],
        projectId: pCabinet.id,
        sourceBookId: deepWorkBook.id,
        relatedNoteIds: [],
        pinned: true,
      },
      {
        title: "Чек-лист спокойного релиза перед выкаткой",
        kind: "work_doc",
        summary: "Пять обязательных проверок интерфейса, которые экономят часы срочных исправлений после релиза.",
        content:
          "Перед переводом задачи проекта в «Готово» проверь пять состояний:\n• Пустой экран (нет данных / первый вход пользователя — есть ли понятная подсказка?)\n• Состояние загрузки и блокировка повторного клика по кнопке сохранения\n• Понятное сообщение при сетевой ошибке без потери введённого текста\n• Читаемость на узком экране ноутбука и телефона\n• Обновление связанных счётчиков сразу после действия",
        tags: ["QA", "релиз", "интерфейсы", "работа"],
        projectId: pCabinet.id,
        sourceBookId: normanBook.id,
        relatedNoteIds: [],
        pinned: true,
      },
      {
        title: "Почему плоский список из 25 задач вызывает ступор",
        kind: "reflection",
        summary: "Мозг путает длину списка с объёмом угрозы. На виду должны быть максимум 3 главных шага, остальное — по уровню энергии.",
        content:
          "Наблюдение за своей работой: если открыть утром длинный список, где вперемешку лежат «Сдать квартальный план», «Позвонить курьеру» и «Прочитать главу книги», включается избегание.\n\nЧто реально разгружает:\n• Жёсткий лимит в 3 главных шага дня (Топ-3).\n• Маркировка по энергии: когда к 17:00 голова уже не варит, можно отфильтровать «Лёгкие шаги» и спокойно закрыть пару мелких дел без насилия над собой.",
        tags: ["рефлексия", "энергия", "планирование", "самочувствие"],
        projectId: pUklad.id,
        sourceBookId: habitsBook.id,
        relatedNoteIds: [],
        pinned: false,
      },
      {
        title: "Типографика спокойного интерфейса без визуального шума",
        kind: "learning",
        summary: "Отказ от микротекста 9–10px, максимум три смысловых акцента на карточку и честные отступы.",
        content:
          "Конспект по ревизии интерфейсов:\n1. Любой текст мельче 12px заставляет щуриться и создаёт ощущение «сложной панели самолёта».\n2. В карточке задачи не нужно одновременно выводить 7 цветных плашек — достаточно проекта, оценки времени и связи с источником.\n3. Быстрый ввод (Quick Capture) не должен уводить пользователя со страницы, на которой он работал.",
        tags: ["UX", "типографика", "дизайн-система"],
        projectId: pDesign.id,
        sourceBookId: normanBook.id,
        relatedNoteIds: [],
        pinned: false,
      },
      {
        title: "Защита от ошибки планирования: буфер 25% в рабочих проектах",
        kind: "atomic",
        summary: "Любая оценка срока по памяти учитывает только идеальный путь. Умножай оценку сложных задач на 1.25–1.5.",
        content:
          "По Канеману, при планировании мы смотрим «изнутри» задачи и игнорируем внешнюю статистику: ревью, уточнения требований, переключения и усталость.\n\nПрактическое применение для квартального плана Q3:\n• Планировать плотную загрузку максимум на 4 дня из 5.\n• Пятницу оставлять под закрытие хвостов, ревью и разбор Входящих.",
        tags: ["мышление", "сроки", "управление"],
        projectId: pQuarter.id,
        sourceBookId: kahnemanBook.id,
        relatedNoteIds: [],
        pinned: false,
      },
    ])
    .returning();

  // Wire bidirectional relatedNoteIds for the Second Brain graph!
  const [nAnchor, nChecklist, nEnergy, nTypo, nBuffer] = insertedNotes;
  await db
    .update(knowledgeNotes)
    .set({ relatedNoteIds: [nChecklist.id, nEnergy.id] })
    .where(eq(knowledgeNotes.id, nAnchor.id));
  await db
    .update(knowledgeNotes)
    .set({ relatedNoteIds: [nAnchor.id, nTypo.id] })
    .where(eq(knowledgeNotes.id, nChecklist.id));
  await db
    .update(knowledgeNotes)
    .set({ relatedNoteIds: [nAnchor.id, nBuffer.id] })
    .where(eq(knowledgeNotes.id, nEnergy.id));
  await db
    .update(knowledgeNotes)
    .set({ relatedNoteIds: [nChecklist.id] })
    .where(eq(knowledgeNotes.id, nTypo.id));
  await db
    .update(knowledgeNotes)
    .set({ relatedNoteIds: [nEnergy.id] })
    .where(eq(knowledgeNotes.id, nBuffer.id));

  // 4. Unified Tasks (Work + Personal + Planner)
  await db.insert(tasks).values([
    {
      title: "Проверить пустые состояния оплаты и закрыть QA-чек-лист v2.4",
      notes: "Пройтись по 5 пунктам из заметки «Чек-лист спокойного релиза», особенно таймаут карты.",
      status: "in_progress",
      domain: "work",
      projectId: pCabinet.id,
      linkedNoteId: nChecklist.id,
      scheduledDate: today,
      scheduledTime: "10:30",
      estimateMinutes: 45,
      energy: "deep",
      isTopFocus: true,
    },
    {
      title: "Собрать черновик из 3 приоритетов команды на Q3",
      notes: "Не стремиться к идеальному тексту — сначала скелет из тезисов и буфер 20% по заметке Канемана.",
      status: "todo",
      domain: "work",
      projectId: pQuarter.id,
      linkedNoteId: nBuffer.id,
      scheduledDate: today,
      scheduledTime: "14:00",
      estimateMinutes: 30,
      energy: "deep",
      isTopFocus: true,
    },
    {
      title: "Выровнять размеры шрифтов карточек в тёмной и вечерней теме",
      notes: "Убедиться, что вторичные подписи не меньше 12px и контраст читается без напряжения.",
      status: "todo",
      domain: "work",
      projectId: pDesign.id,
      linkedNoteId: nTypo.id,
      scheduledDate: today,
      scheduledTime: null,
      estimateMinutes: 25,
      energy: "steady",
      isTopFocus: true,
    },
    {
      title: "Ответить партнёрам по срокам тестовой раскатки (20% трафика)",
      notes: "Короткое письмо с датой старта и метрикой успеха.",
      status: "waiting",
      domain: "work",
      projectId: pCabinet.id,
      scheduledDate: today,
      scheduledTime: "16:30",
      estimateMinutes: 15,
      energy: "light",
      isTopFocus: false,
    },
    {
      title: "Прочитать 2 страницы «Глубокой работы» перед сном и выписать 1 мысль",
      notes: "Глава про ритуал завершения рабочего дня.",
      status: "todo",
      domain: "learning",
      projectId: pUklad.id,
      linkedBookId: deepWorkBook.id,
      scheduledDate: today,
      scheduledTime: "21:00",
      estimateMinutes: 15,
      energy: "light",
      isTopFocus: false,
    },
    {
      title: "Отправить бухгалтерии закрывающий акт за прошлый спринт",
      notes: "Файл уже лежит в папке документов — осталось только прикрепить и отправить.",
      status: "todo",
      domain: "work",
      projectId: null,
      scheduledDate: yesterday, // Gently overdue item to demonstrate 1-click stress-free reschedule!
      scheduledTime: null,
      estimateMinutes: 10,
      energy: "light",
      isTopFocus: false,
    },
    {
      title: "Подготовить демо-стенд кабинета для пятничного показа",
      notes: "Проверить тестовый аккаунт и свежие данные.",
      status: "todo",
      domain: "work",
      projectId: pCabinet.id,
      scheduledDate: tomorrow,
      scheduledTime: "11:00",
      estimateMinutes: 30,
      energy: "steady",
      isTopFocus: false,
    },
    {
      title: "Провести 25-минутную синхронизацию по плану Q3",
      notes: "Показать стоп-лист, чтобы разгрузить команду от второстепенных запросов.",
      status: "todo",
      domain: "work",
      projectId: pQuarter.id,
      scheduledDate: inThreeDays,
      scheduledTime: "13:00",
      estimateMinutes: 25,
      energy: "steady",
      isTopFocus: false,
    },
    {
      title: "Собрать шаблоны карточек для библиотеки компонентов",
      notes: "Когда закроем базовую типографику.",
      status: "todo",
      domain: "work",
      projectId: pDesign.id,
      scheduledDate: null, // Someday / Backlog without forced date!
      scheduledTime: null,
      estimateMinutes: 40,
      energy: "steady",
      isTopFocus: false,
    },
    {
      title: "Убрать 4 лишних поля из формы онбординга v2.4",
      notes: "Согласовано с продуктом, форма стала вдвое короче.",
      status: "done",
      domain: "work",
      projectId: pCabinet.id,
      scheduledDate: today,
      scheduledTime: "09:30",
      estimateMinutes: 25,
      energy: "steady",
      isTopFocus: false,
      completedAt: new Date(),
    },
  ]);

  // 5. Inbox (Brain Dump waiting for 1-click triage)
  await db.insert(inboxItems).values([
    {
      text: "Спросить у Максима, нужен ли экспорт отчёта в CSV уже в релизе v2.4 или уносим в v2.5",
      contextHint: "work",
      processed: false,
    },
    {
      text: "Мысль: если задача откладывается три дня подряд — значит, она сформулирована как проект, а не как 15-минутный шаг",
      contextHint: "thought",
      processed: false,
    },
    {
      text: "Заказать сменный фильтр для увлажнителя воздуха и кофе в зёрнах",
      contextHint: "home",
      processed: false,
    },
    {
      text: "Записаться на профилактический чекап зрения на следующей неделе",
      contextHint: "task",
      processed: false,
    },
  ]);

  // 6. Household & Shopping
  await db.insert(householdItems).values([
    {
      kind: "chore",
      title: "Проветрить рабочую комнату и разобрать кружки со стола",
      roomOrCategory: "Кабинет",
      cadenceLabel: "Каждый день · 5 мин",
      dueToday: true,
      done: false,
    },
    {
      kind: "chore",
      title: "Полить растения и долить воду в увлажнитель",
      roomOrCategory: "Гостиная",
      cadenceLabel: "2 раза в неделю",
      dueToday: true,
      done: false,
    },
    {
      kind: "chore",
      title: "Запустить стирку спортивной формы",
      roomOrCategory: "Ванная",
      cadenceLabel: "По средам и субботам",
      dueToday: false,
      done: true,
    },
    {
      kind: "shopping",
      title: "Овсяное молоко, творог и зелень на завтрак",
      roomOrCategory: "Продукты",
      cadenceLabel: "У дома",
      dueToday: true,
      done: false,
    },
    {
      kind: "shopping",
      title: "Батарейки AA для беспроводной мыши",
      roomOrCategory: "Мелочи",
      cadenceLabel: "Маркетплейс",
      dueToday: false,
      done: false,
    },
  ]);

  // 7. Finance
  await db.insert(financeBills).values([
    {
      title: "Интернет и домашняя связь",
      category: "Дом и связь",
      amount: 1150,
      dueDayLabel: "До 20 числа",
      paidThisMonth: false,
    },
    {
      title: "Облачные сервисы и ИИ-инструменты для работы",
      category: "Рабочие подписки",
      amount: 2400,
      dueDayLabel: "До 24 числа",
      paidThisMonth: false,
    },
    {
      title: "Коммунальные платежи",
      category: "Обязательное",
      amount: 6800,
      dueDayLabel: "Оплачено 10 числа",
      paidThisMonth: true,
    },
  ]);

  await db.insert(financeTransactions).values([
    {
      title: "Основное поступление (аванс / проект)",
      category: "Доход",
      kind: "income",
      amount: 145000,
      dateKey: yesterday,
    },
    {
      title: "Закупка продуктов на неделю",
      category: "Продукты",
      kind: "expense",
      amount: 5400,
      dateKey: yesterday,
    },
    {
      title: "Обед и кофе перед рабочей встречей",
      category: "Повседневное",
      kind: "expense",
      amount: 890,
      dateKey: today,
    },
  ]);

  await db.insert(systemMeta).values([
    { key: "seeded_uklad_v2", value: "true" },
    { key: "focus_sessions_count", value: "4" },
    { key: "daily_intention", value: "Спокойно закрыть ревью кабинета v2.4 и не распыляться на мелкие чаты до обеда." },
    { key: "reserve_goal", value: "35000" },
  ]);
}
