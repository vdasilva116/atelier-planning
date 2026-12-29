"use client";

import { type ChangeEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { Button, chipClass, ErrorText, Spinner } from "@/components/ui";
import { parseIsbn } from "../isbn";

/**
 * Lecture du code-barres directement sur l'appareil : aucune image n'est envoyée.
 * Safari n'a pas de lecteur intégré, d'où zxing (chargé seulement à l'ouverture du scanner).
 */
async function loadReader() {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
  const wasm = new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href;
  prepareZXingModule({
    overrides: { locateFile: (path: string) => (path.endsWith(".wasm") ? wasm : path) },
  });
  return async (image: ImageData | Blob) => {
    const codes = await readBarcodes(image, { formats: ["EAN13"], tryHarder: true });
    for (const code of codes) {
      // Le code du prix ou d'un autre produit est ignoré.
      const isbn = parseIsbn(code.text);
      if (isbn) return isbn;
    }
    return null;
  };
}

const PAUSE_MS = 120;

export function BarcodeScanner({
  onFound,
  onCancel,
}: {
  onFound: (isbn: string) => void;
  onCancel: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"starting" | "scanning" | "blocked">("starting");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string>();
  const found = useEffectEvent((isbn: string) => {
    navigator.vibrate?.(60);
    onFound(isbn);
  });

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach((t) => t.stop());

    async function start() {
      // La caméra n'existe que sur une adresse sécurisée (https ou localhost).
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Pas de caméra");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      const element = video.current;
      if (stopped || !element) return stop();
      element.srcObject = stream;
      await element.play();
      const read = await loadReader();
      if (stopped) return;
      setState("scanning");

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      while (!stopped && context) {
        if (element.videoWidth > 0) {
          canvas.width = element.videoWidth;
          canvas.height = element.videoHeight;
          context.drawImage(element, 0, 0);
          const isbn = await read(context.getImageData(0, 0, canvas.width, canvas.height));
          if (isbn && !stopped) {
            stopped = true;
            stop();
            found(isbn);
            return;
          }
        }
        await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
      }
    }
    start().catch(() => {
      stop();
      if (!stopped) setState("blocked");
    });
    return () => {
      stopped = true;
      stop();
    };
  }, []);

  async function readPhoto(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setError(undefined);
    setReading(true);
    try {
      const isbn = await (await loadReader())(file);
      if (isbn) return onFound(isbn);
      setError("Code-barres illisible. Reprends la photo de plus près, bien nette.");
    } catch {
      setError("Impossible de lire cette photo.");
    } finally {
      setReading(false);
      input.value = "";
    }
  }

  return (
    <div className="space-y-4">
      {state === "blocked" ? (
        <p className="bg-accent-soft rounded-md px-4 py-3 text-sm">
          La caméra n’est pas disponible. Autorise-la dans ton navigateur, ou prends le code-barres
          en photo.
        </p>
      ) : (
        <div className="bg-surface-sunken relative aspect-4/3 overflow-hidden rounded-md">
          <video ref={video} muted playsInline className="size-full object-cover" />
          {state === "starting" ? (
            <span className="text-ink-muted absolute inset-0 flex items-center justify-center gap-2 text-sm">
              <Spinner /> Ouverture de la caméra…
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-x-[12%] inset-y-[30%] rounded-md border-2 border-white shadow-[0_0_0_999px_rgb(0_0_0/0.35)]"
            />
          )}
        </div>
      )}
      <p role="status" className="text-ink-muted text-sm">
        {state === "scanning" && "Place le code-barres au dos du livre dans le cadre."}
      </p>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-2">
        <label className={chipClass(false, "h-11! cursor-pointer focus-within:ring-2")}>
          {reading ? <Spinner /> : null}
          Utiliser une photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={reading}
            onChange={readPhoto}
          />
        </label>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Chercher par titre
        </Button>
      </div>
    </div>
  );
}
