import "server-only";
import { cache } from "react";
import { createHash } from "node:crypto";
import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { requireUser } from "@/lib/session";
import { plannerInvite, plannerShare } from "./schema";

/** Les planners des autres auxquels j'ai accès. */
export const getSharedWithMe = cache(async () => {
  const me = await requireUser();
  return db
    .select({ id: user.id, name: user.name, role: plannerShare.role })
    .from(plannerShare)
    .innerJoin(user, eq(user.id, plannerShare.ownerId))
    .where(eq(plannerShare.guestId, me.id))
    .orderBy(asc(user.name));
});

/** Les personnes qui ont accès à mon planner. */
export async function getMyGuests() {
  const me = await requireUser();
  return db
    .select({ id: user.id, name: user.name, email: user.email, role: plannerShare.role })
    .from(plannerShare)
    .innerJoin(user, eq(user.id, plannerShare.guestId))
    .where(eq(plannerShare.ownerId, me.id))
    .orderBy(asc(user.name));
}

export async function getPendingInvites() {
  const me = await requireUser();
  return db
    .select({
      id: plannerInvite.id,
      role: plannerInvite.role,
      expiresAt: plannerInvite.expiresAt,
    })
    .from(plannerInvite)
    .where(and(eq(plannerInvite.ownerId, me.id), gt(plannerInvite.expiresAt, new Date())))
    .orderBy(asc(plannerInvite.createdAt));
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function getInvite(token: string) {
  const [row] = await db
    .select({ ownerId: plannerInvite.ownerId, ownerName: user.name, role: plannerInvite.role })
    .from(plannerInvite)
    .innerJoin(user, eq(user.id, plannerInvite.ownerId))
    .where(
      and(eq(plannerInvite.tokenHash, hashToken(token)), gt(plannerInvite.expiresAt, new Date())),
    );
  return row ?? null;
}
