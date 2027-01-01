"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateProfile } from "../actions";
import type { MyProfile } from "../queries";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

export function ProfileForm({ profile }: { profile: MyProfile }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom">
          <Input
            name="name"
            defaultValue={profile.name}
            required
            maxLength={80}
            autoComplete="name"
          />
        </Field>
        <Field label="Email" hint="L’email sert à la connexion, il ne se modifie pas ici.">
          <Input value={profile.email} disabled readOnly />
        </Field>
        <Field label="Ville">
          <Input
            name="city"
            defaultValue={profile.city ?? ""}
            maxLength={80}
            placeholder="Lyon"
            autoComplete="address-level2"
          />
        </Field>
        <Field label="Téléphone">
          <Input
            name="phone"
            type="tel"
            defaultValue={profile.phone ?? ""}
            maxLength={30}
            placeholder="+33 6 12 34 56 78"
            autoComplete="tel"
          />
        </Field>
        <div>
          <Field
            label="Sexe"
            hint="« Femme » ajoute le suivi du cycle à ton planner. Ton choix n’est montré à personne."
          >
            <Select key={profile.sex} name="sex" defaultValue={profile.sex ?? ""}>
              <option value="">Non précisé</option>
              <option value="femme">Femme</option>
              <option value="homme">Homme</option>
            </Select>
          </Field>
          {profile.sex === "femme" && (
            <Link
              href="/planner/moi/cycle"
              className="text-accent mt-2 inline-block text-sm font-semibold"
            >
              Ouvrir le suivi du cycle
            </Link>
          )}
        </div>
        <Field label="Site web">
          <Input
            name="website"
            type="url"
            defaultValue={profile.website ?? ""}
            maxLength={200}
            placeholder="https://exemple.fr"
            autoComplete="url"
          />
        </Field>
        <Field label="Bio" className="sm:col-span-2">
          <Textarea
            name="bio"
            defaultValue={profile.bio ?? ""}
            maxLength={500}
            rows={4}
            placeholder="Quelques mots sur toi…"
          />
        </Field>
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit" loading={pending}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <p role="status" className="text-sm">
          {state?.error && <span className="text-danger">{state.error}</span>}
          {state?.saved && !pending && <span className="text-ink-muted">Profil enregistré ✓</span>}
        </p>
      </div>
    </form>
  );
}
