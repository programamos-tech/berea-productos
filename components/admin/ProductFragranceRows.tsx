"use client";

import Image from "next/image";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { productRowRemoveBtnClass } from "@/components/admin/ProductSizeRows";
import {
  panelInputClass,
  panelLabelClass,
  panelMutedClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";
import { assertProductImageSize } from "@/lib/product-image-upload";
import { shouldUnoptimizeStorageImageUrl } from "@/lib/storage-public-url";

export type FragranceRowInitial = {
  label: string;
  existingImagePath?: string | null;
  previewUrl?: string | null;
};

type RowState = {
  id: number;
  label: string;
  existingImagePath: string | null;
  serverPreviewUrl: string | null;
  objectPreviewUrl: string | null;
  /** Cambia solo para vaciar el campo de archivo; si cambiara al elegir, se perdería la foto. */
  fileKey: number;
};

type Props = {
  initialRows: FragranceRowInitial[];
};

export function ProductFragranceRows({ initialRows }: Props) {
  const nextId = useRef(initialRows.length);
  const [rows, setRows] = useState<RowState[]>(() =>
    initialRows
      .map((r, id) => ({
        id,
        label: r.label,
        existingImagePath: r.existingImagePath?.trim() || null,
        serverPreviewUrl: r.previewUrl?.trim() || null,
        objectPreviewUrl: null,
        fileKey: 0,
      }))
      .filter((r) => r.label.trim()),
  );
  const blobUrls = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = blobUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  const patch = (id: number, next: Partial<RowState>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...next } : r)));

  const pickImage = (row: RowState, input: HTMLInputElement) => {
    const file = input.files?.[0];
    const message = assertProductImageSize(file);
    if (message) alert(message);
    if (!file || message) {
      input.value = "";
      patch(row.id, { objectPreviewUrl: null });
      return;
    }
    const url = URL.createObjectURL(file);
    blobUrls.current.add(url);
    patch(row.id, { objectPreviewUrl: url });
  };

  return (
    <div>
      <span className={panelLabelClass}>Fragancias o tonos</span>
      {rows.length > 0 ? (
        <div className="mb-3 space-y-3">
          {rows.map((row) => {
            const preview = row.objectPreviewUrl ?? row.serverPreviewUrl;
            return (
              <div key={row.id}>
                <div className="flex max-w-xl gap-2">
                  <label
                    title={preview ? "Cambiar foto" : "Añadir foto"}
                    className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-[var(--admin-coral-mist)] text-[var(--admin-coral-hover)] focus-within:ring-2 focus-within:ring-[var(--admin-coral)] dark:bg-zinc-800 dark:text-[#b79cf6]"
                  >
                    {preview ? (
                      <Image
                        src={preview}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover"
                        unoptimized={
                          preview.startsWith("blob:") ||
                          shouldUnoptimizeStorageImageUrl(preview)
                        }
                      />
                    ) : (
                      <ImagePlus className="size-5" strokeWidth={1.75} aria-hidden />
                    )}
                    <input
                      key={row.fileKey}
                      name="fragrance_option_image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={`Foto de ${row.label.trim() || "la fragancia o tono"}`}
                      className="sr-only"
                      onChange={(e) => pickImage(row, e.currentTarget)}
                    />
                  </label>
                  <input
                    name="fragrance_option"
                    value={row.label}
                    onChange={(e) => patch(row.id, { label: e.target.value })}
                    placeholder="Ej. Lavanda"
                    aria-label="Nombre de la fragancia o tono"
                    autoComplete="off"
                    className={panelInputClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setRows((prev) => prev.filter((r) => r.id !== row.id))
                    }
                    className={productRowRemoveBtnClass}
                    aria-label="Quitar fragancia o tono"
                  >
                    <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
                  </button>
                </div>
                <input
                  type="hidden"
                  name="fragrance_image_existing"
                  value={row.existingImagePath ?? ""}
                />
                {preview ? (
                  <button
                    type="button"
                    onClick={() =>
                      patch(row.id, {
                        existingImagePath: null,
                        serverPreviewUrl: null,
                        objectPreviewUrl: null,
                        fileKey: row.fileKey + 1,
                      })
                    }
                    className={`mt-1 min-h-9 text-caption hover:underline ${panelMutedClass}`}
                  >
                    Quitar foto
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => {
          const id = nextId.current++;
          setRows((prev) => [
            ...prev,
            {
              id,
              label: "",
              existingImagePath: null,
              serverPreviewUrl: null,
              objectPreviewUrl: null,
              fileKey: 0,
            },
          ]);
        }}
        className={`${panelSecondaryBtnClass} gap-2 px-4`}
      >
        <Plus className="size-4" strokeWidth={1.75} aria-hidden />
        Añadir fragancia o tono
      </button>
    </div>
  );
}
