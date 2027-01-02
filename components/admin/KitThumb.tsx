import Image from "next/image";
import { Gift } from "lucide-react";
import { shouldUnoptimizeStorageImageUrl } from "@/lib/storage-public-url";

/** Foto pequeña del kit, o su ícono si no tiene. */
export function KitThumb({ imageUrl }: { imageUrl: string | null }) {
  return (
    <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--admin-coral-mist)] text-[var(--admin-coral-hover)] dark:bg-[#b79cf6]/10 dark:text-[#b79cf6]">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes="48px"
          className="object-cover"
          unoptimized={shouldUnoptimizeStorageImageUrl(imageUrl)}
        />
      ) : (
        <Gift className="size-5" strokeWidth={1.75} aria-hidden />
      )}
    </span>
  );
}
