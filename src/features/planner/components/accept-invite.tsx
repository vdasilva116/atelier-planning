"use client";

import { useState } from "react";
import { Button, Chip, ErrorText } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { acceptInvite } from "../actions";
import type { ShareRole } from "../schema";

const choices: { value: ShareRole | null; label: string }[] = [
  { value: null, label: "Pas maintenant" },
  { value: "read", label: "Oui, en lecture" },
  { value: "edit", label: "Oui, en modification" },
];

export function AcceptInvite({ token, ownerName }: { token: string; ownerName: string }) {
  const [shareBack, setShareBack] = useState<ShareRole | null>(null);
  const { pending, error, run } = useAction();
  return (
    <div className="mt-6 space-y-6">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">
          Partager aussi ton planner avec {ownerName} ?
        </legend>
        <div className="flex flex-wrap gap-2">
          {choices.map((c) => (
            <Chip
              key={c.label}
              active={shareBack === c.value}
              onClick={() => setShareBack(c.value)}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      <Button
        type="button"
        className="w-full"
        loading={pending}
        onClick={() => run(() => acceptInvite(token, shareBack))}
      >
        Accepter l’invitation
      </Button>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
