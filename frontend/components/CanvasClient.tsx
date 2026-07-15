"use client";

import dynamic from "next/dynamic";
import type { ImageMeta } from "@/lib/types";

// Konva touches `window`, so it must never render on the server.
const AnnotationCanvas = dynamic(() => import("./AnnotationCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-black/40 text-sm text-gray-500">
      Loading canvas…
    </div>
  ),
});

export default function CanvasClient(props: {
  image: ImageMeta;
  imageSrc: string;
}) {
  return <AnnotationCanvas {...props} />;
}
