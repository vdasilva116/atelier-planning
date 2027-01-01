"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { addMonths } from "@/lib/dates";
import { id, monthKey, requiredText } from "@/lib/validation";
import { requireUser } from "@/lib/session";
import { refreshPlanner } from "@/features/planner/access";
import { type BudgetAccess, createJointAccount, editBudget } from "./access";
import type { MonthChange } from "./money";
import { getContacts } from "./queries";
import {
  budgetAccount,
  budgetAccountMember,
  budgetCategory,
  budgetEntry,
  budgetRecurring,
} from "./schema";
import { categoryInput, entryInput, fixedInput, recurringInput } from "./validation";

async function ownsCategory(budget: BudgetAccess, categoryId: string | null) {
  if (!categoryId) return true;
  return (
    (await db.$count(
      budgetCategory,
      and(eq(budgetCategory.id, categoryId), eq(budgetCategory.accountId, budget.id)),
    )) > 0
  );
}

const entryOf = (budget: BudgetAccess, entryId: string) =>
  and(
    eq(budgetEntry.id, entryId),
    eq(budgetEntry.accountId, budget.id),
    budget.seesPrivate || budget.joint ? undefined : eq(budgetEntry.isPrivate, false),
  );

export async function saveEntry(slug: string, ref: string, entryId: string | null, input: unknown) {
  const schema = z.object({ entryId: id.nullable(), data: entryInput });
  return editBudget(
    slug,
    ref,
    schema,
    { entryId, data: input },
    async (budget, parsed, planner) => {
      const data = { ...parsed.data, isPrivate: budget.seesPrivate && parsed.data.isPrivate };
      if (!(await ownsCategory(budget, data.categoryId))) return { error: "Catégorie introuvable" };
      if (parsed.entryId) {
        await db.update(budgetEntry).set(data).where(entryOf(budget, parsed.entryId));
      } else {
        await db
          .insert(budgetEntry)
          .values({ ...data, accountId: budget.id, createdBy: planner.viewerId });
      }
    },
  );
}

export async function deleteEntry(slug: string, ref: string, entryId: string) {
  return editBudget(slug, ref, id, entryId, async (budget, valid) => {
    await db.delete(budgetEntry).where(entryOf(budget, valid));
  });
}

export async function addRecurring(slug: string, ref: string, input: unknown) {
  return editBudget(slug, ref, recurringInput, input, async (budget, parsed) => {
    const data = { ...parsed, isPrivate: budget.seesPrivate && parsed.isPrivate };
    if (!(await ownsCategory(budget, data.categoryId))) return { error: "Catégorie introuvable" };
    await db.insert(budgetRecurring).values({ ...data, accountId: budget.id });
  });
}

const recurringOf = (budget: BudgetAccess, lineId: string) =>
  and(
    eq(budgetRecurring.id, lineId),
    eq(budgetRecurring.accountId, budget.id),
    budget.seesPrivate || budget.joint ? undefined : eq(budgetRecurring.isPrivate, false),
  );

/** Ligne fixe qui existe bien ce mois-là. */
async function findRecurring(budget: BudgetAccess, lineId: string, month: string) {
  const [row] = await db.select().from(budgetRecurring).where(recurringOf(budget, lineId));
  return row && row.startMonth <= month && (!row.endMonth || month <= row.endMonth) ? row : null;
}
const NO_LINE = { error: "Ligne introuvable" };
const lineInMonth = { lineId: id, month: monthKey };

const withChange = (month: string, change: MonthChange) =>
  sql`${budgetRecurring.changes} || ${JSON.stringify({ [month]: change })}::jsonb`;

/** Modifie une ligne fixe pour un seul mois, ou pour ce mois et tous les suivants. */
export async function changeRecurring(
  slug: string,
  ref: string,
  lineId: string,
  month: string,
  scope: "month" | "following",
  input: unknown,
) {
  const schema = z.object({
    ...lineInMonth,
    scope: z.enum(["month", "following"]),
    data: fixedInput,
  });
  return editBudget(
    slug,
    ref,
    schema,
    { lineId, month, scope, data: input },
    async (budget, parsed) => {
      const row = await findRecurring(budget, parsed.lineId, parsed.month);
      if (!row) return NO_LINE;
      const where = recurringOf(budget, row.id);
      const { categoryId, ...change } = parsed.data;
      if (parsed.scope === "month") {
        await db
          .update(budgetRecurring)
          .set({ changes: withChange(parsed.month, change) })
          .where(where);
        return;
      }
      if (!(await ownsCategory(budget, categoryId))) return { error: "Catégorie introuvable" };
      // Les mois d'après gardent leurs propres exceptions, les mois d'avant leur historique.
      const split = (keep: (m: string) => boolean) =>
        Object.fromEntries(Object.entries(row.changes).filter(([m]) => keep(m)));
      const later = split((m) => m > parsed.month);
      const next = { ...change, categoryId, changes: later };
      if (parsed.month === row.startMonth) {
        await db.update(budgetRecurring).set(next).where(where);
        return;
      }
      await db.transaction(async (tx) => {
        await tx
          .update(budgetRecurring)
          .set({
            endMonth: addMonths(parsed.month, -1),
            changes: split((m) => m < parsed.month),
          })
          .where(where);
        const { accountId, kind, isPrivate, endMonth } = row;
        await tx
          .insert(budgetRecurring)
          .values({ accountId, kind, isPrivate, endMonth, ...next, startMonth: parsed.month });
      });
    },
  );
}

/** Ne pas compter une ligne fixe ce mois-ci, ou la remettre comme d'habitude. */
export async function skipRecurring(
  slug: string,
  ref: string,
  lineId: string,
  month: string,
  skipped: boolean,
) {
  const schema = z.object({ ...lineInMonth, skipped: z.boolean() });
  return editBudget(slug, ref, schema, { lineId, month, skipped }, async (budget, data) => {
    if (!(await findRecurring(budget, data.lineId, data.month))) return NO_LINE;
    await db
      .update(budgetRecurring)
      .set({
        changes: data.skipped
          ? withChange(data.month, { skipped: true })
          : sql`${budgetRecurring.changes} - ${data.month}::text`,
      })
      .where(recurringOf(budget, data.lineId));
  });
}

/** Arrête une ligne fixe à partir d'un mois. Les mois d'avant gardent leur historique. */
export async function stopRecurring(slug: string, ref: string, lineId: string, month: string) {
  return editBudget(slug, ref, z.object(lineInMonth), { lineId, month }, async (budget, data) => {
    const row = await findRecurring(budget, data.lineId, data.month);
    if (!row) return NO_LINE;
    const where = recurringOf(budget, row.id);
    if (data.month <= row.startMonth) await db.delete(budgetRecurring).where(where);
    else {
      await db
        .update(budgetRecurring)
        .set({ endMonth: addMonths(data.month, -1) })
        .where(where);
    }
  });
}

export async function saveCategory(
  slug: string,
  ref: string,
  categoryId: string | null,
  input: unknown,
) {
  const schema = z.object({ categoryId: id.nullable(), data: categoryInput });
  return editBudget(slug, ref, schema, { categoryId, data: input }, async (budget, parsed) => {
    if (parsed.categoryId) {
      await db
        .update(budgetCategory)
        .set(parsed.data)
        .where(
          and(eq(budgetCategory.id, parsed.categoryId), eq(budgetCategory.accountId, budget.id)),
        );
    } else {
      await db.insert(budgetCategory).values({ ...parsed.data, accountId: budget.id });
    }
  });
}

export async function deleteCategory(slug: string, ref: string, categoryId: string) {
  return editBudget(slug, ref, id, categoryId, async (budget, valid) => {
    await db
      .delete(budgetCategory)
      .where(and(eq(budgetCategory.id, valid), eq(budgetCategory.accountId, budget.id)));
  });
}

export async function openJointAccount(name: string, contactId: string): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = requiredText(40, "Donne un nom au compte").safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const contact = (await getContacts()).find((c) => c.id === contactId);
  if (!contact) return { error: "Choisis une personne avec qui tu partages un planner." };
  await createJointAccount(parsed.data, [me.id, contact.id]);
  refreshPlanner();
  return {};
}

/** Je ne suis plus titulaire. Le compte disparaît avec son dernier titulaire. */
export async function leaveJointAccount(accountId: string): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = id.safeParse(accountId);
  if (!parsed.success) return { error: "Compte introuvable" };
  await db.transaction(async (tx) => {
    const left = await tx
      .delete(budgetAccountMember)
      .where(
        and(eq(budgetAccountMember.accountId, parsed.data), eq(budgetAccountMember.userId, me.id)),
      )
      .returning();
    if (left.length === 0) return;
    const others = await tx
      .select()
      .from(budgetAccountMember)
      .where(eq(budgetAccountMember.accountId, parsed.data));
    if (others.length === 0) {
      await tx.delete(budgetAccount).where(eq(budgetAccount.id, parsed.data));
    }
  });
  refreshPlanner();
  return {};
}
