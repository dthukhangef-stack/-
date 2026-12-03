"use client";

import React, { useState } from "react";
import {
  Check,
  Home,
  Plus,
  ShoppingBag,
  Trash2,
  Wallet,
} from "lucide-react";
import { formatRuDate } from "@/lib/uklad-helpers";
import type { UkladSnapshot } from "@/lib/uklad-types";

export function HouseholdView({
  snapshot,
  onAction,
}: {
  snapshot: UkladSnapshot;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
}) {
  const [choreTitle, setChoreTitle] = useState("");
  const [choreRoom, setChoreRoom] = useState("Дом");
  const [shopTitle, setShopTitle] = useState("");
  const [shopCat, setShopCat] = useState("Продукты");

  const chores = snapshot.household.filter((h) => h.kind === "chore");
  const shopping = snapshot.household.filter((h) => h.kind === "shopping");

  const addChore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!choreTitle.trim()) return;
    const title = choreTitle.trim();
    setChoreTitle("");
    await onAction(
      {
        action: "add_household",
        kind: "chore",
        title,
        roomOrCategory: choreRoom.trim() || "Дом",
        cadenceLabel: "На сегодня",
        dueToday: true,
      },
      "Домашнее дело добавлено.",
    );
  };

  const addShopping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopTitle.trim()) return;
    const title = shopTitle.trim();
    setShopTitle("");
    await onAction(
      {
        action: "add_household",
        kind: "shopping",
        title,
        roomOrCategory: shopCat.trim() || "Покупки",
        cadenceLabel: "Список",
        dueToday: true,
      },
      "Добавлено в покупки.",
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header>
        <div
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--accent-ink)" }}
        >
          Опора повседневности без фонового стресса
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Быт и список покупок
        </h1>
        <p className="mt-1 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
          Домашняя рутина и мелочи для магазина вынесены отдельно от рабочих задач, чтобы не засорять Планер.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chores */}
        <section className="uklad-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5" style={{ color: "var(--accent-ink)" }} />
            <h2 className="text-lg font-bold">Домашний ритм ({chores.length})</h2>
          </div>

          <form onSubmit={addChore} className="flex flex-col gap-2 sm:flex-row">
            <input
              value={choreTitle}
              onChange={(e) => setChoreTitle(e.target.value)}
              placeholder="Какое домашнее дело не забыть?"
              className="uklad-input flex-1 px-3.5 py-2.5 text-sm"
            />
            <input
              value={choreRoom}
              onChange={(e) => setChoreRoom(e.target.value)}
              placeholder="Зона"
              className="uklad-input w-full px-3 py-2.5 text-sm sm:w-28"
            />
            <button
              type="submit"
              disabled={!choreTitle.trim()}
              className="uklad-btn-primary inline-flex items-center justify-center gap-1 px-4 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить</span>
            </button>
          </form>

          <div className="space-y-2">
            {chores.map((item) => (
              <div
                key={item.id}
                className="uklad-raised flex items-center justify-between gap-3 px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    void onAction({ action: "toggle_household", id: item.id })
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2"
                    style={{
                      borderColor: item.done
                        ? "var(--accent)"
                        : "var(--border-strong)",
                      backgroundColor: item.done ? "var(--accent)" : "transparent",
                      color: "var(--accent-fg)",
                    }}
                  >
                    {item.done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-[15px] font-medium ${
                        item.done ? "line-through opacity-60" : ""
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      {item.roomOrCategory}
                      {item.cadenceLabel ? ` · ${item.cadenceLabel}` : ""}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void onAction({ action: "delete_household", id: item.id })
                  }
                  className="p-1.5 opacity-60 hover:opacity-100"
                  title="Удалить"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Shopping List */}
        <section className="uklad-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShoppingBag
              className="h-5 w-5"
              style={{ color: "var(--accent-ink)" }}
            />
            <h2 className="text-lg font-bold">Список покупок ({shopping.length})</h2>
          </div>

          <form onSubmit={addShopping} className="flex flex-col gap-2 sm:flex-row">
            <input
              value={shopTitle}
              onChange={(e) => setShopTitle(e.target.value)}
              placeholder="Добавить покупку в 1 строку…"
              className="uklad-input flex-1 px-3.5 py-2.5 text-sm"
            />
            <input
              value={shopCat}
              onChange={(e) => setShopCat(e.target.value)}
              placeholder="Отдел"
              className="uklad-input w-full px-3 py-2.5 text-sm sm:w-28"
            />
            <button
              type="submit"
              disabled={!shopTitle.trim()}
              className="uklad-btn-primary inline-flex items-center justify-center gap-1 px-4 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              <span>В список</span>
            </button>
          </form>

          <div className="space-y-2">
            {shopping.map((item) => (
              <div
                key={item.id}
                className="uklad-raised flex items-center justify-between gap-3 px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    void onAction({ action: "toggle_household", id: item.id })
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2"
                    style={{
                      borderColor: item.done
                        ? "var(--accent)"
                        : "var(--border-strong)",
                      backgroundColor: item.done ? "var(--accent)" : "transparent",
                      color: "var(--accent-fg)",
                    }}
                  >
                    {item.done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-[15px] font-medium ${
                        item.done ? "line-through opacity-60" : ""
                      }`}
                    >
                      {item.title}
                    </div>
                    <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      {item.roomOrCategory}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void onAction({ action: "delete_household", id: item.id })
                  }
                  className="p-1.5 opacity-60 hover:opacity-100"
                  title="Удалить"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function FinanceView({
  snapshot,
  onAction,
}: {
  snapshot: UkladSnapshot;
  onAction: (payload: Record<string, unknown>, toastMsg?: string) => Promise<void>;
}) {
  const [txTitle, setTxTitle] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txKind, setTxKind] = useState<"expense" | "income">("expense");
  const [txCat, setTxCat] = useState("Повседневное");

  const [billTitle, setBillTitle] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [billDue, setBillDue] = useState("До 25 числа");

  const income = snapshot.transactions
    .filter((t) => t.kind === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const expense = snapshot.transactions
    .filter((t) => t.kind === "expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const currentBalance = income - expense;

  const unpaidBillsSum = snapshot.bills
    .filter((b) => !b.paidThisMonth)
    .reduce((sum, b) => sum + b.amount, 0);

  const safeFree = currentBalance - unpaidBillsSum;

  const submitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(txAmount);
    if (!txTitle.trim() || !amt || amt <= 0) return;
    await onAction(
      {
        action: "add_transaction",
        title: txTitle.trim(),
        amount: amt,
        kind: txKind,
        category: txCat.trim() || "Общее",
        dateKey: snapshot.todayKey,
      },
      "Операция записана.",
    );
    setTxTitle("");
    setTxAmount("");
  };

  const submitBill = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billAmount);
    if (!billTitle.trim() || !amt || amt <= 0) return;
    await onAction(
      {
        action: "add_bill",
        title: billTitle.trim(),
        amount: amt,
        dueDayLabel: billDue.trim() || "Ежемесячно",
        category: "Обязательное",
      },
      "Регулярный платёж добавлен.",
    );
    setBillTitle("");
    setBillAmount("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <header>
        <div
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--accent-ink)" }}
        >
          Ясность денег без сложной бухгалтерии
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          Финансы и обязательные платежи
        </h1>
        <p className="mt-1 text-[15px]" style={{ color: "var(--ink-secondary)" }}>
          Главный показатель спокойствия — сколько реально свободно после вычета всех предстоящих обязательных счетов.
        </p>
      </header>

      {/* 3 Clear Numbers */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="uklad-card p-5">
          <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
            Фактический баланс сейчас
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums">
            {currentBalance.toLocaleString("ru-RU")} ₽
          </div>
          <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
            Поступления − расходы
          </div>
        </div>

        <div className="uklad-card p-5">
          <div className="text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
            Зарезервировано под счета месяца
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums">
            {unpaidBillsSum.toLocaleString("ru-RU")} ₽
          </div>
          <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
            Неоплаченные обязательные платежи
          </div>
        </div>

        <div
          className="rounded-2xl p-5"
          style={{
            backgroundColor: "var(--accent-soft)",
            border: "1px solid var(--border-strong)",
          }}
        >
          <div
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--accent-ink)" }}
          >
            Безопасный свободный остаток
          </div>
          <div
            className="mt-1 text-2xl font-bold tabular-nums"
            style={{ color: "var(--accent-ink)" }}
          >
            {safeFree.toLocaleString("ru-RU")} ₽
          </div>
          <div className="mt-1 text-xs" style={{ color: "var(--ink-secondary)" }}>
            Можно распределять без риска забыть про счета
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Regular Bills */}
        <section className="uklad-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5" style={{ color: "var(--accent-ink)" }} />
            <h2 className="text-lg font-bold">
              Регулярные счета и подписки ({snapshot.bills.length})
            </h2>
          </div>

          <div className="space-y-2">
            {snapshot.bills.map((bill) => (
              <div
                key={bill.id}
                className="uklad-raised flex items-center justify-between gap-3 px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() =>
                    void onAction(
                      { action: "toggle_bill_paid", id: bill.id },
                      bill.paidThisMonth
                        ? "Отметка оплаты снята."
                        : "Платёж отмечен оплаченным в этом месяце!",
                    )
                  }
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2"
                    style={{
                      borderColor: bill.paidThisMonth
                        ? "var(--accent)"
                        : "var(--border-strong)",
                      backgroundColor: bill.paidThisMonth
                        ? "var(--accent)"
                        : "transparent",
                      color: "var(--accent-fg)",
                    }}
                  >
                    {bill.paidThisMonth && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-[15px] font-medium ${
                        bill.paidThisMonth ? "line-through opacity-60" : ""
                      }`}
                    >
                      {bill.title}
                    </div>
                    <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      {bill.category} · {bill.dueDayLabel}
                    </div>
                  </div>
                </button>

                <span className="shrink-0 text-sm font-bold tabular-nums">
                  {bill.amount.toLocaleString("ru-RU")} ₽
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={submitBill}
            className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-[1fr_110px_130px_auto]"
          >
            <input
              value={billTitle}
              onChange={(e) => setBillTitle(e.target.value)}
              placeholder="Новый регулярный счёт…"
              className="uklad-input px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={1}
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
              placeholder="Сумма ₽"
              className="uklad-input px-3 py-2 text-xs"
            />
            <input
              value={billDue}
              onChange={(e) => setBillDue(e.target.value)}
              placeholder="Срок"
              className="uklad-input px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!billTitle.trim() || !billAmount}
              className="uklad-btn-secondary px-3 py-2 text-xs font-semibold"
            >
              + Счёт
            </button>
          </form>
        </section>

        {/* Transactions Ledger */}
        <section className="uklad-card space-y-4 p-5 sm:p-6">
          <h2 className="text-lg font-bold">Журнал доходов и расходов</h2>

          <form onSubmit={submitTx} className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_120px_125px]">
              <input
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                placeholder="Описание операции…"
                className="uklad-input px-3.5 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Сумма ₽"
                className="uklad-input px-3 py-2 text-sm"
              />
              <select
                value={txKind}
                onChange={(e) =>
                  setTxKind(e.target.value as "expense" | "income")
                }
                className="uklad-input px-3 py-2 text-sm"
              >
                <option value="expense">Расход (−)</option>
                <option value="income">Доход (+)</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-2">
              <input
                value={txCat}
                onChange={(e) => setTxCat(e.target.value)}
                placeholder="Категория"
                className="uklad-input w-44 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={!txTitle.trim() || !txAmount}
                className="uklad-btn-primary px-4 py-2 text-xs"
              >
                Записать операцию
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {snapshot.transactions.map((tx) => (
              <div
                key={tx.id}
                className="uklad-raised flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-medium">{tx.title}</div>
                  <div className="text-xs" style={{ color: "var(--ink-muted)" }}>
                    {tx.category} · {formatRuDate(tx.dateKey, snapshot.todayKey)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className="text-sm font-bold tabular-nums"
                    style={{
                      color:
                        tx.kind === "income"
                          ? "var(--accent-ink)"
                          : "var(--ink-primary)",
                    }}
                  >
                    {tx.kind === "income" ? "+" : "−"}
                    {tx.amount.toLocaleString("ru-RU")} ₽
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void onAction({ action: "delete_transaction", id: tx.id })
                    }
                    className="p-1 opacity-50 hover:opacity-100"
                    title="Удалить запись"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
