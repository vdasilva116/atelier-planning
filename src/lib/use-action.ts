"use client";

import { useState, useTransition } from "react";

export type ActionResult = { error?: string };

/** Lance une Server Action avec son état de chargement et son message d'erreur. */
export function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  function run(action: () => Promise<ActionResult>, onSuccess?: () => void) {
    setError(undefined);
    start(async () => {
      try {
        const result = await action();
        if (result?.error) setError(result.error);
        else onSuccess?.();
      } catch {
        setError("Impossible d’enregistrer. Vérifie ta connexion et réessaie.");
      }
    });
  }
  return { pending, error, run };
}
