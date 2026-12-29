import Link from "next/link";
import { Suspense } from "react";
import { Card, PageLoading } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { getInvite } from "@/features/planner/queries";
import { AcceptInvite } from "@/features/planner/components/accept-invite";

// Le lien est secret : il ne doit pas partir vers d'autres sites ni être indexé.
export const metadata = {
  title: "Invitation",
  referrer: "no-referrer" as const,
  robots: { index: false },
};

export default function Page({ params }: PageProps<"/invitation/[token]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Invitation params={params} />
    </Suspense>
  );
}

async function Invitation({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const me = await requireUser();
  const invite = await getInvite(token);

  if (!invite || invite.ownerId === me.id) {
    return (
      <Card className="mx-auto max-w-md">
        <h1 className="text-2xl font-semibold">
          {invite ? "C’est ton invitation" : "Invitation expirée"}
        </h1>
        <p className="text-ink-muted mt-2 text-sm">
          {invite
            ? "Envoie ce lien à la personne avec qui tu veux partager ton planner."
            : "Ce lien a déjà servi, a été annulé ou a plus de 7 jours. Demande-en un nouveau."}
        </p>
        <Link href="/planner/moi" className="text-accent mt-4 inline-block text-sm font-semibold">
          Aller à mon planner
        </Link>
      </Card>
    );
  }
  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold">{invite.ownerName} t’invite sur son planner</h1>
      <p className="text-ink-muted mt-2 text-sm">
        {invite.role === "edit"
          ? "Tu pourras tout voir et modifier, sauf ce qui est privé."
          : "Tu pourras tout voir, sauf ce qui est privé, sans rien modifier."}
      </p>
      <AcceptInvite token={token} ownerName={invite.ownerName} />
    </Card>
  );
}
