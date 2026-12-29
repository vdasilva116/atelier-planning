import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { getCurrentUser } from "@/lib/session";
import type { Planner } from "@/features/planner/access";
import { giftItem, giftList } from "./schema";

const itemFields = {
  id: giftItem.id,
  listId: giftItem.listId,
  title: giftItem.title,
  priceCents: giftItem.priceCents,
  url: giftItem.url,
  note: giftItem.note,
  reservedBy: giftItem.reservedBy,
};

/** Le propriétaire ne reçoit jamais les réservations, même cachées dans la page. */
const hideFrom =
  (isOwner: boolean) =>
  <T extends { reservedBy: string | null }>(item: T): T =>
    isOwner ? { ...item, reservedBy: null } : item;

export async function getGiftLists(planner: Planner) {
  const lists = await db
    .select({
      id: giftList.id,
      title: giftList.title,
      date: giftList.date,
      token: giftList.token,
    })
    .from(giftList)
    .where(eq(giftList.ownerId, planner.ownerId))
    .orderBy(desc(giftList.createdAt));
  const items = lists.length
    ? await db
        .select(itemFields)
        .from(giftItem)
        .where(
          inArray(
            giftItem.listId,
            lists.map((l) => l.id),
          ),
        )
        .orderBy(asc(giftItem.createdAt))
    : [];
  const visible = items.map(hideFrom(planner.isOwner));
  return lists.map((l) => ({ ...l, items: visible.filter((i) => i.listId === l.id) }));
}
export type GiftList = Awaited<ReturnType<typeof getGiftLists>>[number];
export type Gift = GiftList["items"][number];

/** Liste ouverte par son lien public, sans compte. */
export async function getPublicList(token: string) {
  const [list] = await db
    .select({
      id: giftList.id,
      title: giftList.title,
      date: giftList.date,
      ownerId: giftList.ownerId,
      ownerName: user.name,
    })
    .from(giftList)
    .innerJoin(user, eq(user.id, giftList.ownerId))
    .where(eq(giftList.token, token));
  if (!list) return null;
  const { ownerId, ...info } = list;
  const isOwner = (await getCurrentUser())?.id === ownerId;
  const items = await db
    .select(itemFields)
    .from(giftItem)
    .where(eq(giftItem.listId, list.id))
    .orderBy(asc(giftItem.createdAt));
  return { ...info, isOwner, items: items.map(hideFrom(isOwner)) };
}
