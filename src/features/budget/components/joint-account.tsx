"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, chipClass, ErrorText, Field, Input, Select } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { leaveJointAccount, openJointAccount } from "../actions";

export function NewJointAccount({
  contacts,
  first,
}: {
  contacts: { id: string; name: string }[];
  first: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { pending, error, run } = useAction();
  const close = () => setOpen(false);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    run(() => openJointAccount(String(data.get("name")), String(data.get("contact"))), close);
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-accent hover:bg-surface-sunken flex h-10 items-center gap-1 rounded-md px-3 text-sm font-semibold whitespace-nowrap"
      >
        <Icon name="plus" className="size-4" /> {first ? "Ouvrir un compte joint" : "Autre compte"}
      </button>
      {open && (
        <Modal title="Nouveau compte joint" onClose={close}>
          {contacts.length === 0 ? (
            <div className="space-y-4 text-sm">
              <p>
                Un compte joint s’ouvre avec quelqu’un qui partage déjà un planner avec toi.
                Commence par l’inviter.
              </p>
              <Link href="/partage" className={chipClass(true)}>
                Inviter quelqu’un
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Field label="Nom">
                <Input name="name" required maxLength={40} defaultValue="Compte joint" />
              </Field>
              <Field label="Avec">
                <Select name="contact" required>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="text-ink-muted text-sm">
                Le compte apparaît dans vos deux planners et vous pouvez tous les deux le modifier.
                Vos autres invités ne le voient pas.
              </p>
              <ErrorText>{error}</ErrorText>
              <Button type="submit" className="w-full" loading={pending}>
                Ouvrir le compte
              </Button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}

export function LeaveAccount({ accountId, alone }: { accountId: string; alone: boolean }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  return (
    <div>
      <ConfirmButton
        className="-ml-5"
        loading={pending}
        confirm={alone ? "Supprimer définitivement ?" : "Confirmer ?"}
        onConfirm={() =>
          run(
            () => leaveJointAccount(accountId),
            () => router.replace("/planner/moi/budget"),
          )
        }
      >
        {alone ? "Supprimer ce compte" : "Quitter ce compte"}
      </ConfirmButton>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
