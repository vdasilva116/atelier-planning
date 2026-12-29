import "server-only";
import { and, between, count, eq, isNotNull, sql, sum } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { daysInMonth, fromLocal } from "@/lib/dates";
import { budgetEntry, budgetRecurring } from "@/features/budget/schema";
import { findBudget } from "@/features/budget/access";
import { fixedLines, summarize } from "@/features/budget/money";
import { waterDay } from "@/features/eau/schema";
import { book } from "@/features/livres/schema";
import { screenTitle } from "@/features/films/schema";
import { type Planner, visibleTo } from "@/features/planner/access";
import { workout } from "@/features/sport/schema";
import { task } from "@/features/taches/schema";

const monthSql = (column: PgColumn) => sql<string>`to_char(${column}, 'YYYY-MM')`;

/** Chiffres de chaque mois entre deux mois inclus. Le privé est exclu pour les invités. */
export async function getMonths(planner: Planner, months: string[]) {
  const from = `${months[0]}-01`;
  const lastMonth = months[months.length - 1];
  const to = `${lastMonth}-${daysInMonth(lastMonth)}`;
  const owner = planner.ownerId;
  const doneMonth = sql<string>`to_char(${task.doneAt} at time zone 'Europe/Paris', 'YYYY-MM')`;
  const budget = await findBudget(planner, "perso");
  const budgetPrivacy = visibleTo(planner, budgetEntry.isPrivate);

  const [water, sport, tasks, books, screens, entries, recurring] = await Promise.all([
    db
      .select({
        month: monthSql(waterDay.date),
        ml: sum(waterDay.ml).mapWith(Number),
        days: count(),
      })
      .from(waterDay)
      .where(
        and(eq(waterDay.ownerId, owner), between(waterDay.date, from, to), sql`${waterDay.ml} > 0`),
      )
      .groupBy(monthSql(waterDay.date)),
    db
      .select({
        month: monthSql(workout.date),
        sessions: count(),
        minutes: sum(workout.minutes).mapWith(Number),
      })
      .from(workout)
      .where(
        and(
          eq(workout.ownerId, owner),
          between(workout.date, from, to),
          visibleTo(planner, workout.isPrivate),
        ),
      )
      .groupBy(monthSql(workout.date)),
    db
      .select({ month: doneMonth, n: count() })
      .from(task)
      .where(
        and(
          eq(task.ownerId, owner),
          isNotNull(task.doneAt),
          between(task.doneAt, fromLocal(from), fromLocal(to, "23:59:59")),
          visibleTo(planner, task.isPrivate),
        ),
      )
      .groupBy(sql`1`),
    db
      .select({ month: monthSql(book.finishedOn), title: book.title })
      .from(book)
      .where(
        and(eq(book.ownerId, owner), eq(book.status, "read"), between(book.finishedOn, from, to)),
      ),
    db
      .select({ month: monthSql(screenTitle.watchedOn), title: screenTitle.title })
      .from(screenTitle)
      .where(and(eq(screenTitle.ownerId, owner), between(screenTitle.watchedOn, from, to))),
    db
      .select({
        month: monthSql(budgetEntry.date),
        kind: budgetEntry.kind,
        cents: sum(budgetEntry.amountCents).mapWith(Number),
      })
      .from(budgetEntry)
      .where(
        and(
          eq(budgetEntry.accountId, budget!.id),
          between(budgetEntry.date, from, to),
          budgetPrivacy,
        ),
      )
      .groupBy(monthSql(budgetEntry.date), budgetEntry.kind),
    db
      .select()
      .from(budgetRecurring)
      .where(
        and(
          eq(budgetRecurring.accountId, budget!.id),
          visibleTo(planner, budgetRecurring.isPrivate),
        ),
      ),
  ]);

  return months.map((month) => {
    const w = water.find((r) => r.month === month);
    const s = sport.find((r) => r.month === month);
    const fixed = summarize(fixedLines(recurring, month));
    const cents = (kind: "income" | "expense") =>
      entries.find((r) => r.month === month && r.kind === kind)?.cents ?? 0;
    return {
      month,
      /** Moyenne sur les jours notés, null si rien n'a été noté. */
      waterPerDay: w ? Math.round(w.ml / w.days) : null,
      waterDays: w?.days ?? 0,
      sessions: s?.sessions ?? 0,
      minutes: s?.minutes ?? 0,
      tasks: tasks.find((r) => r.month === month)?.n ?? 0,
      books: books.filter((r) => r.month === month).map((r) => r.title),
      screens: screens.filter((r) => r.month === month).map((r) => r.title),
      income: fixed.income + cents("income"),
      expense: fixed.expense + cents("expense"),
    };
  });
}
export type MonthRecap = Awaited<ReturnType<typeof getMonths>>[number];
