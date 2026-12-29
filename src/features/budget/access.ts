import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { findPlanner, type Planner, refreshPlanner } from "@/features/planner/access";
import { budgetAccount, budgetAccountMember, budgetCategory } from "./schema";
import { accountRef, DEFAULT_CATEGORIES } from "./validation";

export type BudgetAccess = {
  id: string;
  ref: string;
  name: string;
  joint: boolean;
  canEdit: boolean;
  /** Les lignes privées n'existent que dans un budget personnel, vues par son propriétaire. */
  seesPrivate: boolean;
};

async function createWithCategories(values: typeof budgetAccount.$inferInsert, members: string[]) {
  return db.transaction(async (tx) => {
    const [account] = await tx
      .insert(budgetAccount)
      .values(values)
      .onConflictDoNothing()
      .returning();
    if (!account) return null;
    await tx.insert(budgetCategory).values(
      DEFAULT_CATEGORIES.map((name, i) => ({
        accountId: account.id,
        name,
        createdAt: new Date(Date.now() + i), // garde l'ordre de la liste
      })),
    );
    if (members.length) {
      await tx
        .insert(budgetAccountMember)
        .values(members.map((userId) => ({ accountId: account.id, userId })));
    }
    return account;
  });
}

export const createJointAccount = (name: string, members: string[]) =>
  createWithCategories({ name }, members);

/** Budget personnel, créé à la première visite. */
async function personalAccount(ownerId: string) {
  const find = async () =>
    (await db.select().from(budgetAccount).where(eq(budgetAccount.ownerId, ownerId)))[0];
  return (
    (await find()) ?? (await createWithCategories({ ownerId, name: "Perso" }, [])) ?? (await find())
  );
}

/**
 * Un compte joint n'apparaît que si la personne connectée en est titulaire,
 * même quand elle a accès au planner de l'autre titulaire.
 */
export async function getJointAccounts(planner: Planner) {
  const mine = db
    .select({ id: budgetAccountMember.accountId })
    .from(budgetAccountMember)
    .where(eq(budgetAccountMember.userId, planner.viewerId));
  return db
    .select({ id: budgetAccount.id, name: budgetAccount.name })
    .from(budgetAccount)
    .innerJoin(budgetAccountMember, eq(budgetAccountMember.accountId, budgetAccount.id))
    .where(and(eq(budgetAccountMember.userId, planner.ownerId), inArray(budgetAccount.id, mine)))
    .orderBy(budgetAccount.createdAt);
}

export async function findBudget(planner: Planner, ref: string): Promise<BudgetAccess | null> {
  if (ref === "perso") {
    const account = await personalAccount(planner.ownerId);
    return {
      id: account.id,
      ref,
      name: account.name,
      joint: false,
      canEdit: planner.canEdit,
      seesPrivate: planner.isOwner,
    };
  }
  const account = (await getJointAccounts(planner)).find((a) => a.id === ref);
  // Titulaire = droits complets, quel que soit le rôle sur le planner.
  return account ? { ...account, ref, joint: true, canEdit: true, seesPrivate: false } : null;
}

/** Même principe que editPlanner, mais pour un compte. */
export async function editBudget<S extends z.ZodType>(
  slug: string,
  ref: string,
  schema: S,
  input: unknown,
  run: (budget: BudgetAccess, data: z.infer<S>, planner: Planner) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  const planner = await findPlanner(String(slug));
  const validRef = accountRef.safeParse(ref);
  const budget = planner && validRef.success ? await findBudget(planner, validRef.data) : null;
  if (!planner || !budget?.canEdit) return { error: "Tu n’as pas le droit de modifier ce budget." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Saisie invalide" };
  const result = await run(budget, parsed.data, planner);
  refreshPlanner();
  return result ?? {};
}
