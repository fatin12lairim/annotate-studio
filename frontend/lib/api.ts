import axios from "axios";
import type {
  AnnotationResponse,
  AnnotationSaveRequest,
  AutoAnnotateRequest,
  AutoAnnotateResponse,
  ImageMeta,
} from "./types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

/** Turn a relative image URL from the API into an absolute one. */
export function resolveImageUrl(url: string): string {
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
}

// ---------- Images ----------
export async function uploadImages(files: File[]): Promise<ImageMeta[]> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  const { data } = await client.post<ImageMeta[]>("/images/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function listImages(): Promise<ImageMeta[]> {
  const { data } = await client.get<ImageMeta[]>("/images");
  return data;
}

export async function getImage(imageId: string): Promise<ImageMeta> {
  const { data } = await client.get<ImageMeta>(`/images/${imageId}`);
  return data;
}

export async function deleteImage(imageId: string): Promise<void> {
  await client.delete(`/images/${imageId}`);
}

// ---------- Annotations ----------
export async function getAnnotations(
  imageId: string
): Promise<AnnotationResponse> {
  const { data } = await client.get<AnnotationResponse>(
    `/annotations/${imageId}`
  );
  return data;
}

export async function saveAnnotations(
  imageId: string,
  payload: AnnotationSaveRequest
): Promise<void> {
  await client.post(`/annotations/${imageId}`, payload);
}

// ---------- Auto-annotate ----------
export async function autoAnnotate(
  imageId: string,
  payload: AutoAnnotateRequest
): Promise<AutoAnnotateResponse> {
  const { data } = await client.post<AutoAnnotateResponse>(
    `/autoannotate/${imageId}`,
    payload
  );
  return data;
}

export default client;
