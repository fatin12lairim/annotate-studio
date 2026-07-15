"use client";

import { useEffect, useRef, useState } from "react";
import { Stage, Layer, Image as KonvaImage, Rect } from "react-konva";
import type Konva from "konva";
import BoundingBox from "./BoundingBox";
import { useAnnotationStore } from "@/store/useAnnotationStore";
import { colorForClass } from "@/lib/colors";
import type { ImageMeta } from "@/lib/types";

interface Props {
  image: ImageMeta;
  imageSrc: string;
}

interface DraftBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export default function AnnotationCanvas({ image, imageSrc }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [draft, setDraft] = useState<DraftBox | null>(null);
  const drawing = useRef(false);
  const start = useRef({ x: 0, y: 0 });

  const {
    boxes,
    classes,
    activeClassId,
    selectedBoxId,
    addBox,
    updateBox,
    selectBox,
  } = useAnnotationStore();

  // Load the HTMLImageElement for Konva.
  useEffect(() => {
    const el = new window.Image();
    el.crossOrigin = "anonymous";
    el.src = imageSrc;
    el.onload = () => setImgEl(el);
  }, [imageSrc]);

  // Fit image to container on load / resize.
  useEffect(() => {
    const fit = () => {
      const c = containerRef.current;
      if (!c) return;
      const width = c.clientWidth;
      const height = c.clientHeight;
      setSize({ width, height });

      const s = Math.min(width / image.width, height / image.height) * 0.95;
      setScale(s);
      setPos({
        x: (width - image.width * s) / 2,
        y: (height - image.height * s) / 2,
      });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [image.width, image.height]);

  // Convert a stage pointer position to image-space coords.
  const toImageCoords = (stage: Konva.Stage) => {
    const p = stage.getPointerPosition();
    if (!p) return { x: 0, y: 0 };
    return { x: (p.x - pos.x) / scale, y: (p.y - pos.y) / scale };
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (!stage) return;
    // Only start drawing when clicking empty canvas / image (not a box).
    const clickedEmpty =
      e.target === stage || e.target.getClassName() === "Image";
    if (!clickedEmpty) return;

    selectBox(null);
    const { x, y } = toImageCoords(stage);
    start.current = { x, y };
    drawing.current = true;
    setDraft({ x, y, w: 0, h: 0 });
  };

  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!drawing.current) return;
    const stage = e.target.getStage();
    if (!stage) return;
    const { x, y } = toImageCoords(stage);
    const nx = Math.min(x, start.current.x);
    const ny = Math.min(y, start.current.y);
    setDraft({
      x: nx,
      y: ny,
      w: Math.abs(x - start.current.x),
      h: Math.abs(y - start.current.y),
    });
  };

  const handleMouseUp = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (draft && draft.w > 5 && draft.h > 5) {
      addBox({
        class_id: activeClassId,
        class_name: classes.find((c) => c.id === activeClassId)?.name ?? null,
        x: Math.max(0, draft.x),
        y: Math.max(0, draft.y),
        w: draft.w,
        h: draft.h,
      });
    }
    setDraft(null);
  };

  // Ctrl/Cmd + wheel to zoom around the cursor.
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    if (!e.evt.ctrlKey && !e.evt.metaKey) return;
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const scaleBy = 1.08;
    const newScale = e.evt.deltaY > 0 ? scale / scaleBy : scale * scaleBy;
    const clamped = Math.max(0.1, Math.min(8, newScale));

    const mousePointTo = {
      x: (pointer.x - pos.x) / scale,
      y: (pointer.y - pos.y) / scale,
    };
    setScale(clamped);
    setPos({
      x: pointer.x - mousePointTo.x * clamped,
      y: pointer.y - mousePointTo.y * clamped,
    });
  };

  const nameFor = (classId: number) =>
    classes.find((c) => c.id === classId)?.name ?? `class ${classId}`;

  return (
    <div ref={containerRef} className="h-full w-full bg-black/40">
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        style={{ cursor: drawing.current ? "crosshair" : "default" }}
      >
        <Layer x={pos.x} y={pos.y} scaleX={scale} scaleY={scale}>
          {imgEl && (
            <KonvaImage
              image={imgEl}
              width={image.width}
              height={image.height}
            />
          )}

          {boxes.map((b) => (
            <BoundingBox
              key={b.id}
              box={b}
              color={colorForClass(b.class_id)}
              label={
                nameFor(b.class_id) +
                (b.confidence ? ` ${Math.round(b.confidence * 100)}%` : "")
              }
              scale={scale}
              isSelected={selectedBoxId === b.id}
              onSelect={() => selectBox(b.id ?? null)}
              onChange={(patch) => b.id && updateBox(b.id, patch)}
            />
          ))}

          {draft && (
            <Rect
              x={draft.x}
              y={draft.y}
              width={draft.w}
              height={draft.h}
              stroke={colorForClass(activeClassId)}
              strokeWidth={2 / scale}
              dash={[6 / scale, 4 / scale]}
              fill={`${colorForClass(activeClassId)}22`}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}
