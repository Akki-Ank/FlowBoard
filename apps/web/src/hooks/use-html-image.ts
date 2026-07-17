"use client";

import { useEffect, useState } from "react";

/** Loads a URL into an HTMLImageElement for Konva.Image — no extra dependency needed. */
export function useHtmlImage(url: string | undefined): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!url) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    const onLoad = (): void => setImage(img);
    img.addEventListener("load", onLoad);
    return () => img.removeEventListener("load", onLoad);
  }, [url]);

  return url ? image : null;
}
