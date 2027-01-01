"use client";

import { type FormEvent, type ReactNode, useId } from "react";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, ErrorText, Field, Input, Select, Textarea } from "@/components/ui";
import { type ActionResult, useAction } from "@/lib/use-action";
import {
  deleteCare,
  deletePet,
  deleteSupply,
  deleteTaste,
  saveCare,
  savePet,
  saveSupply,
  saveTaste,
} from "../actions";
import type { Care, Pet, Supply, Taste } from "../queries";
import { REPEATS, VERDICTS } from "../rules";
import { SPECIES } from "../validation";

type Fields = Record<string, FormDataEntryValue>;

/** Fenêtre commune : champs, enregistrer, et supprimer si l'élément existe déjà. */
function FormModal({
  title,
  onClose,
  onSave,
  onDelete,
  deleteHint,
  children,
}: {
  title: string;
  onClose: () => void;
  onSave: (data: Fields) => Promise<ActionResult>;
  onDelete?: () => Promise<ActionResult>;
  deleteHint?: string;
  children: ReactNode;
}) {
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(() => onSave(data), onClose);
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {children}
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {onDelete && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() => deleting.run(onDelete, onClose)}
            >
              Supprimer
            </ConfirmButton>
            {deleteHint && <p className="text-ink-muted text-xs">{deleteHint}</p>}
          </div>
        )}
      </form>
    </Modal>
  );
}

function PetSelect({ pets, petId }: { pets: Pet[]; petId?: string | null }) {
  if (pets.length < 2 && !petId) return null;
  return (
    <Field label="Pour">
      <Select name="petId" defaultValue={petId ?? ""}>
        <option value="">Tous les animaux</option>
        {pets.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** Champ libre avec des idées à choisir. */
function Suggest({
  name,
  ideas,
  ...props
}: {
  name: string;
  ideas: string[];
  maxLength: number;
  defaultValue?: string;
  placeholder?: string;
}) {
  const listId = useId();
  return (
    <>
      <Input name={name} list={listId} required autoComplete="off" {...props} />
      <datalist id={listId}>
        {ideas.map((i) => (
          <option key={i} value={i} />
        ))}
      </datalist>
    </>
  );
}

type Common = { slug: string; onClose: () => void };

export function PetForm({ slug, pet, onClose }: Common & { pet?: Pet }) {
  return (
    <FormModal
      title={pet ? pet.name : "Ajouter un animal"}
      onClose={onClose}
      onSave={(data) => savePet(slug, pet?.id ?? null, data)}
      onDelete={pet && (() => deletePet(slug, pet.id))}
      deleteHint="Ses réserves, ses soins et ses goûts à lui seront supprimés aussi."
    >
      <Field label="Nom">
        <Input name="name" required maxLength={60} defaultValue={pet?.name} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Animal">
          <Select name="species" defaultValue={pet?.species ?? "cat"}>
            {Object.entries(SPECIES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Né le (facultatif)">
          <Input name="birthDate" type="date" defaultValue={pet?.birthDate ?? ""} />
        </Field>
      </div>
      <Field label="Notes (facultatif)">
        <Textarea
          name="note"
          rows={3}
          maxLength={1000}
          placeholder="Vétérinaire, numéro de puce, allergies…"
          defaultValue={pet?.note ?? ""}
        />
      </Field>
    </FormModal>
  );
}

export function SupplyForm({
  slug,
  pets,
  today,
  supply,
  onClose,
}: Common & { pets: Pet[]; today: string; supply?: Supply }) {
  return (
    <FormModal
      title={supply ? supply.name : "Ajouter une réserve"}
      onClose={onClose}
      onSave={(data) => saveSupply(slug, supply?.id ?? null, data)}
      onDelete={supply && (() => deleteSupply(slug, supply.id))}
    >
      <Field label="Produit">
        <Suggest
          name="name"
          maxLength={60}
          defaultValue={supply?.name}
          placeholder="Croquettes, pâtée, litière…"
          ideas={["Croquettes", "Pâtée", "Litière", "Friandises", "Foin", "Antipuces"]}
        />
      </Field>
      <Field label="Marque, taille (facultatif)">
        <Input name="detail" maxLength={100} defaultValue={supply?.detail ?? ""} />
      </Field>
      <PetSelect pets={pets} petId={supply?.petId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Un paquet dure (en jours)" hint="Pour te prévenir avant la fin. Facultatif.">
          <Input
            name="lastsDays"
            type="number"
            inputMode="numeric"
            min={1}
            max={730}
            defaultValue={supply?.lastsDays ?? ""}
          />
        </Field>
        <Field label="Paquet commencé le">
          <Input name="startedOn" type="date" required defaultValue={supply?.startedOn ?? today} />
        </Field>
      </div>
    </FormModal>
  );
}

export function CareForm({
  slug,
  pets,
  today,
  care,
  onClose,
}: Common & { pets: Pet[]; today: string; care?: Care }) {
  return (
    <FormModal
      title={care ? care.title : "Ajouter un soin"}
      onClose={onClose}
      onSave={(data) => saveCare(slug, care?.id ?? null, data)}
      onDelete={care && (() => deleteCare(slug, care.id))}
    >
      <Field label="Soin">
        <Suggest
          name="title"
          maxLength={100}
          defaultValue={care?.title}
          placeholder="Vaccin, vermifuge, changer la litière…"
          ideas={[
            "Vaccin",
            "Vermifuge",
            "Antipuces",
            "Changer la litière",
            "Vétérinaire",
            "Toilettage",
            "Couper les griffes",
          ]}
        />
      </Field>
      <PetSelect pets={pets} petId={care?.petId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prochaine fois">
          <Input name="nextOn" type="date" required defaultValue={care?.nextOn ?? today} />
        </Field>
        <Field label="Se répète">
          <Select name="repeat" defaultValue={care?.repeat ?? ""}>
            <option value="">Une seule fois</option>
            {Object.entries(REPEATS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </FormModal>
  );
}

export function TasteForm({ slug, pets, taste, onClose }: Common & { pets: Pet[]; taste?: Taste }) {
  return (
    <FormModal
      title={taste ? taste.name : "Ajouter une pâtée"}
      onClose={onClose}
      onSave={(data) => saveTaste(slug, taste?.id ?? null, data)}
      onDelete={taste && (() => deleteTaste(slug, taste.id))}
    >
      <Field label="Pâtée ou aliment" hint="Marque et goût, pour la retrouver en magasin.">
        <Input
          name="name"
          required
          maxLength={80}
          defaultValue={taste?.name}
          placeholder="Sheba saumon en sauce"
        />
      </Field>
      <PetSelect pets={pets} petId={taste?.petId} />
      <Field label="Son avis">
        <Select name="verdict" defaultValue={taste?.verdict ?? "love"}>
          {Object.entries(VERDICTS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Notes (facultatif)">
        <Textarea
          name="note"
          rows={2}
          maxLength={300}
          placeholder="Lèche la sauce mais laisse les morceaux"
          defaultValue={taste?.note ?? ""}
        />
      </Field>
    </FormModal>
  );
}
