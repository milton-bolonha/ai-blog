import Image from "next/image";
import { useState } from "react";
import { normalizeImage } from "@/lib/media";

interface CatalogImageProps {
  source?: string;
  title: string;
  sizes: string;
  className: string;
}

export function CatalogImage({ source, title, sizes, className }: CatalogImageProps) {
  const src = normalizeImage(source, title);
  const [failedSource, setFailedSource] = useState<string>();
  const fallback = normalizeImage(null, title);
  return (
    <Image
      fill
      src={failedSource === src ? fallback : src}
      alt={title}
      sizes={sizes}
      className={className}
      onError={() => setFailedSource(src)}
    />
  );
}
