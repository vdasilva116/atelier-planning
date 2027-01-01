import { type ReactNode, Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { getPublicCollection } from "@/features/collections/queries";
import { Poster } from "@/features/films/components/poster";
import { RatingText } from "@/features/films/components/rating";
import { STATUSES as FILM_STATUSES } from "@/features/films/validation";
import { Cover } from "@/features/livres/components/cover";
import { STATUSES as BOOK_STATUSES } from "@/features/livres/validation";

// Page publique mais secrète : non indexée.
export const metadata = {
  title: "Liste partagée",
  referrer: "no-referrer" as const,
  robots: { index: false },
};

export default function Page({ params }: PageProps<"/collection/[token]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Collection params={params} />
    </Suspense>
  );
}

async function Collection({ params }: { params: Promise<{ token: string }> }) {
  const list = await getPublicCollection((await params).token);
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
    <div className="space-y-8">
      <div>
        <p className="text-ink-muted text-sm">La liste de {list.ownerName}</p>
        <h1 className="mt-1 text-4xl font-semibold">
          {list.kind === "films" ? "Films et séries" : "Livres"}
        </h1>
      </div>
      {list.kind === "films" ? (
        <Shelves
          statuses={FILM_STATUSES}
          items={list.films.map((f) => ({
            ...{ id: f.id, status: f.status, title: f.title, detail: f.year },
            ...{ rating: f.rating, liked: f.liked },
            picture: (
              <Poster
                title={f.title}
                year={f.year}
                posterPath={f.posterPath}
                className="shadow-soft w-full"
              />
            ),
          }))}
        />
      ) : (
        <Shelves
          statuses={BOOK_STATUSES}
          items={list.books.map((b) => ({
            ...{ id: b.id, status: b.status, title: b.title, detail: b.author },
            // Les livres se notent de 1 à 5, les films en demi-étoiles.
            ...{ rating: b.rating && b.rating * 2, liked: false },
            picture: (
              <Cover
                title={b.title}
                author={b.author}
                isbn={b.isbn}
                coverId={b.coverId}
                bnfId={b.bnfId}
                className="shadow-soft w-full"
              />
            ),
          }))}
        />
      )}
      {list.kind === "films" && (
        <p className="text-ink-muted text-xs">
          Fiches et affiches : TMDB. Ce produit utilise l’API de TMDB mais n’est ni approuvé ni
          certifié par TMDB.
        </p>
      )}
    </div>
  );
}

type Item = {
  id: string;
  status: string;
  title: string;
  detail: string | number | null;
  rating: number | null;
  liked: boolean;
  picture: ReactNode;
};

function Shelves({ statuses, items }: { statuses: Record<string, string>; items: Item[] }) {
  if (!items.length) return <p className="text-ink-muted text-sm">La liste est encore vide.</p>;
  return Object.entries(statuses).map(([status, label]) => {
    const shelf = items.filter((i) => i.status === status);
    if (!shelf.length) return null;
    return (
      <section key={status} className="space-y-3">
        <h2 className="text-xl font-semibold">{label}</h2>
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7">
          {shelf.map((i) => (
            <li key={i.id}>
              {i.picture}
              <p className="mt-2 line-clamp-2 text-sm font-semibold break-words">{i.title}</p>
              <p className="text-ink-muted line-clamp-1 text-xs">{i.detail}</p>
              <RatingText rating={i.rating} liked={i.liked} />
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
