import Link from "next/link";
import { Suspense } from "react";
import { Badge, Card, PageLoading } from "@/components/ui";
import { formatKey, toKey } from "@/lib/dates";
import { getMyGuests, getPendingInvites, getSharedWithMe } from "@/features/planner/queries";
import {
  GuestRow,
  InviteForm,
  InviteRow,
  LeaveButton,
} from "@/features/planner/components/share-panel";

export const metadata = { title: "Partage" };

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <Suspense fallback={<PageLoading />}>
        <People />
      </Suspense>
      <Card className="max-lg:order-first">
        <h2 className="text-xl font-semibold">Inviter quelqu’un</h2>
        <p className="text-ink-muted mt-1 mb-5 text-sm">
          Que peut faire la personne dans ton planner ?
        </p>
        <InviteForm />
      </Card>
    </div>
  );
}

async function People() {
  const [guests, invites, shared] = await Promise.all([
    getMyGuests(),
    getPendingInvites(),
    getSharedWithMe(),
  ]);
  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <h1 className="text-3xl font-semibold">Partage</h1>
          <p className="text-ink-muted mt-1 text-sm">
            Les personnes qui voient ton planner. Ce que tu marques « privé » leur reste caché.
          </p>
        </div>
        {guests.length + invites.length === 0 ? (
          <p className="text-ink-muted text-sm">
            Personne pour l’instant : ton planner n’est visible que par toi.
          </p>
        ) : (
          <ul className="space-y-2">
            {guests.map((g) => (
              <GuestRow key={g.id} guest={g} />
            ))}
            {invites.map((i) => (
              <InviteRow
                key={i.id}
                invite={{
                  id: i.id,
                  role: i.role,
                  expires: formatKey(toKey(i.expiresAt), { day: "numeric", month: "long" }),
                }}
              />
            ))}
          </ul>
        )}
      </section>

      {shared.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Partagés avec moi</h2>
          <ul className="space-y-2">
            {shared.map((p) => (
              <li
                key={p.id}
                className="border-line bg-surface-raised flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3"
              >
                <Link
                  href={`/planner/${p.id}`}
                  className="hover:text-accent flex min-w-0 items-center gap-3 font-semibold"
                >
                  <span className="truncate">{p.name}</span>
                  <Badge>{p.role === "edit" ? "Modification" : "Lecture"}</Badge>
                </Link>
                <LeaveButton ownerId={p.id} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
