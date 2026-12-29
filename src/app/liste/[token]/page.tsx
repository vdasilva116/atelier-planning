import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { formatKey } from "@/lib/dates";
import { PublicGift } from "@/features/cadeaux/components/public-gift";
import { getPublicList } from "@/features/cadeaux/queries";

// Page publique mais secrète : non indexée, et le lien ne part pas vers les boutiques.
export const metadata = {
  title: "Liste de cadeaux",
  referrer: "no-referrer" as const,
  robots: { index: false },
};

export default function Page({ params }: PageProps<"/liste/[token]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <List params={params} />
    </Suspense>
  );
}

async function List({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const list = await getPublicList(token);
  if (!list) {
    return (
      <div className="mx-auto max-w-xl py-10 text-center">
        <h1 className="text-3xl font-semibold">Liste introuvable</h1>
        <p className="text-ink-muted mt-2 text-sm">
          Ce lien n’est plus partagé. Demande-en un nouveau à la personne qui te l’a envoyé.
        </p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-ink-muted text-sm">La liste de {list.ownerName}</p>
        <h1 className="mt-1 text-4xl font-semibold break-words">{list.title}</h1>
        {list.date && (
          <p className="text-ink-muted mt-1 text-sm">
            Pour le {formatKey(list.date, { day: "numeric", month: "long", year: "numeric" })}
          </p>
        )}
      </div>
      <p className="bg-accent-soft rounded-md px-4 py-3 text-sm">
        {list.isOwner
          ? "C’est la page que verront tes proches. Pour garder la surprise, les réservations ne te sont pas montrées."
          : `Réserve un cadeau pour éviter les doublons. ${list.ownerName} ne verra pas les réservations.`}
      </p>
      {list.items.length === 0 ? (
        <p className="text-ink-muted text-sm">La liste est encore vide.</p>
      ) : (
        <ul className="space-y-3">
          {list.items.map((g) => (
            <PublicGift key={g.id} token={token} gift={g} isOwner={list.isOwner} />
          ))}
        </ul>
      )}
    </div>
  );
}
