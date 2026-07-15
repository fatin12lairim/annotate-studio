"use client";

import { useEffect, useRef } from "react";
import { Rect, Transformer, Label, Tag, Text } from "react-konva";
import type Konva from "konva";
import type { Box } from "@/lib/types";

interface Props {
  box: Box;
  color: string;
  label: string;
  scale: number; // stage scale, to keep stroke/label crisp
  isSelected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<Box>) => void;
}

export default function BoundingBox({
  box,
  color,
  label,
  scale,
  isSelected,
  onSelect,
  onChange,
}: Props) {
  const rectRef = useRef<Konva.Rect>(null);
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (isSelected && trRef.current && rectRef.current) {
      trRef.current.nodes([rectRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected]);

  const strokeWidth = 2 / scale;

  return (
    <>
      <Rect
        ref={rectRef}
        x={box.x}
        y={box.y}
        width={box.w}
        height={box.h}
        stroke={color}
        strokeWidth={strokeWidth}
        fill={isSelected ? `${color}22` : `${color}11`}
        draggable
        onClick={onSelect}
        onTap={onSelect}
        onMouseDown={onSelect}
        onDragEnd={(e) => {
          onChange({ x: e.target.x(), y: e.target.y() });
        }}
        onTransformEnd={() => {
          const node = rectRef.current;
          if (!node) return;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          const newW = Math.max(4, node.width() * scaleX);
          const newH = Math.max(4, node.height() * scaleY);
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: node.x(),
            y: node.y(),
            w: newW,
            h: newH,
          });
        }}
      />

      {/* Class label chip */}
      <Label x={box.x} y={box.y - 20 / scale} scaleX={1 / scale} scaleY={1 / scale}>
        <Tag fill={color} cornerRadius={2} />
        <Text
          text={label}
          fontSize={12}
          fontStyle="bold"
          fill="#ffffff"
          padding={3}
        />
      </Label>

      {isSelected && (
        <Transformer
          ref={trRef}
          rotateEnabled={false}
          borderStroke={color}
          anchorStroke={color}
          anchorFill="#ffffff"
          anchorSize={8}
          ignoreStroke
          boundBoxFunc={(oldBox, newBox) => {
            if (newBox.width < 5 || newBox.height < 5) return oldBox;
            return newBox;
          }}
        />
      )}
    </>
  );
}
