"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import CanvasClient from "@/components/CanvasClient";
import ClassPanel from "@/components/ClassPanel";
import Toolbar from "@/components/Toolbar";
import NavControls from "@/components/NavControls";
import AutoAnnotateModal from "@/components/AutoAnnotateModal";
import {
  getAnnotations,
  listImages,
  resolveImageUrl,
  saveAnnotations,
} from "@/lib/api";
import { downloadYoloTxt } from "@/lib/yolo";
import { useAnnotationStore } from "@/store/useAnnotationStore";
import type { ImageMeta } from "@/lib/types";

export default function AnnotatePage() {
  const params = useParams<{ imageId: string }>();
  const router = useRouter();
  const imageId = params.imageId;

  const [images, setImages] = useState<ImageMeta[]>([]);
  const [image, setImage] = useState<ImageMeta | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const { boxes, setBoxes, selectedBoxId, deleteBox, markSaved, dirty } =
    useAnnotationStore();

  const index = useMemo(
    () => images.findIndex((i) => i.id === imageId),
    [images, imageId]
  );

  // Load the image list once (for prev/next).
  useEffect(() => {
    listImages().then(setImages).catch(() => setImages([]));
  }, []);

  // Load current image + its saved annotations whenever the id changes.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = images.length ? images : await listImages();
        const meta = list.find((i) => i.id === imageId) ?? null;
        if (!active) return;
        setImage(meta);
        const ann = await getAnnotations(imageId);
        if (!active) return;
        setBoxes(ann.boxes);
      } catch {
        setBoxes([]);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const handleSave = useCallback(async () => {
    if (!image) return;
    setSaving(true);
    try {
      await saveAnnotations(image.id, {
        image_width: image.width,
        image_height: image.height,
        boxes,
      });
      markSaved();
      showToast("Annotations saved");
    } catch {
      showToast("Save failed");
    } finally {
      setSaving(false);
    }
  }, [image, boxes, markSaved]);

  const handleExport = () => {
    if (!image) return;
    downloadYoloTxt(image.filename, boxes, image.width, image.height);
  };

  const navigateTo = (i: number) => {
    if (i < 0 || i >= images.length) return;
    router.push(`/annotate/${images[i].id}`);
  };

  // Keyboard shortcuts: delete selected, save, prev/next.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if ((e.key === "Delete" || e.key === "Backspace") && selectedBoxId) {
        e.preventDefault();
        deleteBox(selectedBoxId);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      } else if (e.key === "ArrowLeft" && index > 0) {
        navigateTo(index - 1);
      } else if (e.key === "ArrowRight" && index < images.length - 1) {
        navigateTo(index + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBoxId, index, images, handleSave]);

  return (
    <div className="flex h-screen flex-col bg-panel-bg">
      {/* Top bar */}
      <header className="flex items-center justify-between border-b border-panel-border bg-panel-surface px-4 py-2.5">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-gray-300 hover:text-white"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 text-xs font-bold text-white">
              A
            </span>
            Gallery
          </Link>
          <span className="text-sm text-gray-500 truncate max-w-xs">
            {image?.filename ?? "…"}
          </span>
          {dirty && (
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] text-amber-400">
              unsaved
            </span>
          )}
        </div>
        <NavControls
          index={index}
          total={images.length}
          onPrev={() => navigateTo(index - 1)}
          onNext={() => navigateTo(index + 1)}
        />
      </header>

      {/* Body: left classes · canvas · right toolbar */}
      <div className="flex min-h-0 flex-1">
        <aside className="w-56 shrink-0 border-r border-panel-border bg-panel-surface p-3">
          <ClassPanel />
        </aside>

        <main className="min-w-0 flex-1">
          {image ? (
            <CanvasClient image={image} imageSrc={resolveImageUrl(image.url)} />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">
              Image not found.
            </div>
          )}
        </main>

        <aside className="w-64 shrink-0 border-l border-panel-border bg-panel-surface p-3">
          <Toolbar
            onSave={handleSave}
            onExport={handleExport}
            onAutoAnnotate={() => setModalOpen(true)}
            saving={saving}
          />
        </aside>
      </div>

      {image && (
        <AutoAnnotateModal
          imageId={image.id}
          open={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-md bg-panel-hover px-4 py-2 text-sm text-gray-100 shadow-lg ring-1 ring-panel-border">
          {toast}
        </div>
      )}
    </div>
  );
}
