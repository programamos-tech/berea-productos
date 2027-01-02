"use client";

import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  panelErrorTextClass,
  panelMutedClass,
  panelSecondaryBtnClass,
} from "@/lib/panel-styles";
import {
  assertProductImageSize,
  MAX_PRODUCT_IMAGE_BYTES,
} from "@/lib/product-image-upload";
import { shouldUnoptimizeStorageImageUrl } from "@/lib/storage-public-url";

/** Foto del producto con vista previa de la que se va a subir. */
export function ProductPhotoField({
  currentImageUrl = null,
  removeName,
}: {
  currentImageUrl?: string | null;
  /** Campo que se envía en «on» al quitar la foto guardada. Sin él no se puede quitar. */
  removeName?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ url: string; name: string } | null>(null);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickedUrl = picked?.url;
  useEffect(() => {
    if (!pickedUrl) return;
    return () => URL.revokeObjectURL(pickedUrl);
  }, [pickedUrl]);

  const clear = () => {
    if (inputRef.current) inputRef.current.value = "";
    setPicked(null);
  };

  const shown = picked?.url ?? (removed ? null : currentImageUrl);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--admin-coral-mist)] text-[var(--admin-coral-hover)] dark:bg-zinc-800 dark:text-[#b79cf6]">
        {shown ? (
          <Image
            src={shown}
            alt=""
            fill
            sizes="96px"
            className="object-cover"
            unoptimized={
              Boolean(picked) || shouldUnoptimizeStorageImageUrl(shown)
            }
          />
        ) : (
          <ImagePlus className="size-6" strokeWidth={1.5} aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`${panelSecondaryBtnClass} cursor-pointer px-4 focus-within:border-[var(--admin-coral)] focus-within:ring-1 focus-within:ring-[var(--admin-coral)]`}
          >
            {shown ? "Cambiar foto" : "Elegir foto"}
            <input
              ref={inputRef}
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                const message = assertProductImageSize(file);
                setError(message);
                if (!file || message) {
                  clear();
                  return;
                }
                setPicked({ url: URL.createObjectURL(file), name: file.name });
              }}
            />
          </label>
          {picked || (removeName && shown) ? (
            <button
              type="button"
              onClick={() => (picked ? clear() : setRemoved(true))}
              className={`h-11 px-2 text-body ${panelMutedClass} hover:underline`}
            >
              Quitar
            </button>
          ) : null}
        </div>
        {removeName && removed && !picked ? (
          <input type="hidden" name={removeName} value="on" />
        ) : null}
        {error ? (
          <p role="alert" className={`mt-2 text-caption ${panelErrorTextClass}`}>
            {error}
          </p>
        ) : (
          <p className={`mt-2 truncate text-caption ${panelMutedClass}`}>
            {picked
              ? picked.name
              : `JPG, PNG o WebP, hasta ${MAX_PRODUCT_IMAGE_BYTES / (1024 * 1024)} MB`}
          </p>
        )}
      </div>
    </div>
  );
}
