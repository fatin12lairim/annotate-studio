"use client";

import { useEffect, useState } from "react";
import UploadDropzone from "@/components/UploadDropzone";
import ImageGallery from "@/components/ImageGallery";
import { deleteImage, listImages } from "@/lib/api";
import type { ImageMeta } from "@/lib/types";

export default function HomePage() {
  const [images, setImages] = useState<ImageMeta[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      setImages(await listImages());
    } catch {
      // backend may be down; leave list empty
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleUploaded = (uploaded: ImageMeta[]) => {
    setImages((prev) => [...prev, ...uploaded]);
  };

  const handleDelete = async (id: string) => {
    setImages((prev) => prev.filter((i) => i.id !== id));
    try {
      await deleteImage(id);
    } catch {
      refresh(); // revert on failure
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-white">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold">
              A
            </span>
            Annotate Studio
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Upload images, draw boxes, auto-annotate, and export YOLO labels.
          </p>
        </div>
        <span className="rounded-full border border-panel-border bg-panel-surface px-3 py-1 text-xs text-gray-400">
          {images.length} image{images.length === 1 ? "" : "s"}
        </span>
      </header>

      <UploadDropzone onUploaded={handleUploaded} />

      <div className="mt-8">
        {loading ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : (
          <ImageGallery images={images} onDelete={handleDelete} />
        )}
      </div>
    </main>
  );
}
