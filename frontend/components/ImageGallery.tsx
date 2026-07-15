"use client";

import Link from "next/link";
import { resolveImageUrl } from "@/lib/api";
import type { ImageMeta } from "@/lib/types";

interface Props {
  images: ImageMeta[];
  onDelete: (id: string) => void;
}

export default function ImageGallery({ images, onDelete }: Props) {
  if (images.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-panel-border bg-panel-surface py-16 text-center">
        <p className="text-sm text-gray-400">No images yet.</p>
        <p className="mt-1 text-xs text-gray-600">
          Upload some images to start annotating.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {images.map((img) => (
        <div
          key={img.id}
          className="group relative overflow-hidden rounded-lg border border-panel-border bg-panel-surface"
        >
          <Link href={`/annotate/${img.id}`}>
            <div className="aspect-square overflow-hidden bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveImageUrl(img.url)}
                alt={img.filename}
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
            </div>
          </Link>

          <div className="flex items-center justify-between px-3 py-2">
            <span className="truncate text-xs text-gray-400" title={img.filename}>
              {img.filename}
            </span>
            <button
              onClick={() => onDelete(img.id)}
              className="ml-2 rounded p-1 text-gray-500 opacity-0 transition hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
              title="Delete image"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          </div>

          <div className="absolute left-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-gray-300">
            {img.width}×{img.height}
          </div>
        </div>
      ))}
    </div>
  );
}
