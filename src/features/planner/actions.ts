"use server";

import { randomBytes } from "node:crypto";
import { and, eq, gt, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { refreshPlanner } from "./access";
import { hashToken } from "./queries";
import { plannerInvite, plannerShare } from "./schema";

const role = z.enum(["read", "edit"]);
const INVITE_DAYS = 7;

function refresh() {
  revalidatePath("/partage");
  refreshPlanner();
}

/** Crée un lien d'invitation. Le jeton n'est renvoyé qu'ici, une seule fois. */
export async function createInvite(input: unknown): Promise<ActionResult & { path?: string }> {
  const me = await requireUser();
  const parsed = role.safeParse(input);
  if (!parsed.success) return { error: "Rôle invalide" };
  const token = randomBytes(24).toString("base64url");
  await db.insert(plannerInvite).values({
    ownerId: me.id,
    role: parsed.data,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
  });
  revalidatePath("/partage");
  return { path: `/invitation/${token}` };
}

export async function revokeInvite(inviteId: string): Promise<ActionResult> {
  const me = await requireUser();
  if (!z.uuid().safeParse(inviteId).success) return { error: "Invitation introuvable" };
  await db
    .delete(plannerInvite)
    .where(and(eq(plannerInvite.id, inviteId), eq(plannerInvite.ownerId, me.id)));
  revalidatePath("/partage");
  return {};
}

/** Accepte une invitation et, si demandé, partage mon planner en retour. */
export async function acceptInvite(token: string, shareBack: unknown): Promise<ActionResult> {
  const me = await requireUser();
  const back = role.nullable().safeParse(shareBack);
  if (!back.success) return { error: "Rôle invalide" };

  const result = await db.transaction(async (tx) => {
    // Supprimer l'invitation en la lisant garantit qu'elle ne sert qu'une fois.
    const [invite] = await tx
      .delete(plannerInvite)
      .where(
        and(
          eq(plannerInvite.tokenHash, hashToken(String(token))),
          gt(plannerInvite.expiresAt, new Date()),
          ne(plannerInvite.ownerId, me.id),
        ),
      )
      .returning();
    if (!invite) return null;
    const share = (ownerId: string, guestId: string, r: "read" | "edit") =>
      tx
        .insert(plannerShare)
        .values({ ownerId, guestId, role: r })
        .onConflictDoUpdate({
          target: [plannerShare.ownerId, plannerShare.guestId],
          set: { role: r },
        });
    await share(invite.ownerId, me.id, invite.role);
    if (back.data) await share(me.id, invite.ownerId, back.data);
    return invite.ownerId;
  });
  if (!result) return { error: "Cette invitation n’est plus valable. Demande un nouveau lien." };
  refresh();
  redirect(`/planner/${result}`);
}

export async function setGuestRole(guestId: string, input: unknown): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = role.safeParse(input);
  if (!parsed.success) return { error: "Rôle invalide" };
  await db
    .update(plannerShare)
    .set({ role: parsed.data })
    .where(and(eq(plannerShare.ownerId, me.id), eq(plannerShare.guestId, String(guestId))));
  refresh();
  return {};
}

export async function removeGuest(guestId: string): Promise<ActionResult> {
  const me = await requireUser();
  await db
    .delete(plannerShare)
    .where(and(eq(plannerShare.ownerId, me.id), eq(plannerShare.guestId, String(guestId))));
  refresh();
  return {};
}

/** Je ne veux plus voir le planner de quelqu'un. */
export async function leavePlanner(ownerId: string): Promise<ActionResult> {
  const me = await requireUser();
  await db
    .delete(plannerShare)
    .where(and(eq(plannerShare.ownerId, String(ownerId)), eq(plannerShare.guestId, me.id)));
  refresh();
  return {};
}
