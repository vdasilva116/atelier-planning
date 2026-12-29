"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { addMonths } from "@/lib/dates";
import { id, monthKey, requiredText } from "@/lib/validation";
import { requireUser } from "@/lib/session";
import { refreshPlanner } from "@/features/planner/access";
import { type BudgetAccess, createJointAccount, editBudget } from "./access";
import { getContacts } from "./queries";
import {
  budgetAccount,
  budgetAccountMember,
  budgetCategory,
  budgetEntry,
  budgetRecurring,
} from "./schema";
import { categoryInput, entryInput, recurringInput } from "./validation";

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

/** Arrête une ligne fixe à partir d'un mois. Les mois d'avant gardent leur historique. */
export async function stopRecurring(slug: string, ref: string, lineId: string, month: string) {
  const schema = z.object({ lineId: id, month: monthKey });
  return editBudget(slug, ref, schema, { lineId, month }, async (budget, data) => {
    const where = and(
      eq(budgetRecurring.id, data.lineId),
      eq(budgetRecurring.accountId, budget.id),
      budget.seesPrivate || budget.joint ? undefined : eq(budgetRecurring.isPrivate, false),
    );
    const [row] = await db.select().from(budgetRecurring).where(where);
    if (!row) return { error: "Ligne introuvable" };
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
