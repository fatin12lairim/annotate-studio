export interface ImageMeta {
  id: string;
  filename: string;
  width: number;
  height: number;
  url: string; // relative, e.g. /static/images/<id>.jpg
}

export interface Box {
  id?: string;
  class_id: number;
  class_name?: string | null;
  x: number; // top-left pixel x
  y: number; // top-left pixel y
  w: number; // pixel width
  h: number; // pixel height
  confidence?: number | null;
}

export interface AnnotationClass {
  id: number; // == class_id / YOLO index
  name: string;
  color: string; // hex
}

export interface AnnotationSaveRequest {
  image_width: number;
  image_height: number;
  boxes: Box[];
}

export interface AutoAnnotateRequest {
  classes: string[];
  box_threshold?: number;
  text_threshold?: number;
}

export interface AutoAnnotateResponse {
  image_id: string;
  boxes: Box[];
}

export interface AnnotationResponse {
  image_id: string;
  boxes: Box[];
}
