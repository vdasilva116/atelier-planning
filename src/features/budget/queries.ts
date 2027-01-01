import "server-only";
import { and, asc, between, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { dayInMonth } from "@/lib/dates";
import { user } from "@/lib/db/auth-schema";
import { getMyGuests, getSharedWithMe } from "@/features/planner/queries";
import type { BudgetAccess } from "./access";
import { fixedLines, type Line, skippedLines, summarize } from "./money";
import { budgetAccountMember, budgetCategory, budgetEntry, budgetRecurring } from "./schema";

export async function getMonth(budget: BudgetAccess, month: string) {
  const [entries, recurring, categories] = await Promise.all([
    db
      .select({
        id: budgetEntry.id,
        kind: budgetEntry.kind,
        label: budgetEntry.label,
        amountCents: budgetEntry.amountCents,
        categoryId: budgetEntry.categoryId,
        isPrivate: budgetEntry.isPrivate,
        date: budgetEntry.date,
        authorName: user.name,
      })
      .from(budgetEntry)
      .leftJoin(user, eq(user.id, budgetEntry.createdBy))
      .where(
        and(
          eq(budgetEntry.accountId, budget.id),
          between(budgetEntry.date, `${month}-01`, dayInMonth(month, 31)),
          budget.seesPrivate || budget.joint ? undefined : eq(budgetEntry.isPrivate, false),
        ),
      ),
    db
      .select()
      .from(budgetRecurring)
      .where(
        and(
          eq(budgetRecurring.accountId, budget.id),
          budget.seesPrivate || budget.joint ? undefined : eq(budgetRecurring.isPrivate, false),
        ),
      ),
    db
      .select({
        id: budgetCategory.id,
        name: budgetCategory.name,
        limitCents: budgetCategory.limitCents,
      })
      .from(budgetCategory)
      .where(eq(budgetCategory.accountId, budget.id))
      .orderBy(asc(budgetCategory.createdAt)),
  ]);
  const lines: Line[] = [
    ...entries.map((e) => ({
      ...e,
      fixed: false,
      // « Qui a payé » n'a d'intérêt que sur un compte joint.
      authorName: budget.joint ? e.authorName : null,
    })),
    ...fixedLines(recurring, month),
  ].sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "fr"));
  return { lines, categories, skipped: skippedLines(recurring, month), ...summarize(lines) };
}
export type Category = Awaited<ReturnType<typeof getMonth>>["categories"][number];

/** Les autres titulaires d'un compte joint. */
export function getCoOwners(accountId: string, meId: string) {
  return db
    .select({ id: user.id, name: user.name })
    .from(budgetAccountMember)
    .innerJoin(user, eq(user.id, budgetAccountMember.userId))
    .where(and(eq(budgetAccountMember.accountId, accountId), ne(user.id, meId)));
}

/** Avec qui je peux ouvrir un compte joint : les personnes liées par un partage. */
export async function getContacts() {
  const [owners, guests] = await Promise.all([getSharedWithMe(), getMyGuests()]);
  const contacts = new Map([...owners, ...guests].map((p) => [p.id, { id: p.id, name: p.name }]));
  return [...contacts.values()];
}
