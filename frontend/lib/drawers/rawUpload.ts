/**
 * What the Raw drawer can show of an upload (pipeline bench S4, D308).
 *
 * The service never sends an upload's bytes back: `/v1/files/{id}` has no read route, and the
 * pipeline bench must not add one. So the Raw drawer shows what **this browser** kept when it sent
 * the file, and says plainly when it kept nothing (another tab, another device, a shared link).
 *
 * - The `File` itself stays in an in-memory map for the life of the tab, so "Download the original"
 *   hands back exactly the bytes that were uploaded. A reload loses it.
 * - A text preview of the first {@link RAW_PREVIEW_BYTES} bytes, with the total size, goes to
 *   sessionStorage (`xtalate.raw.<file_id>`), so the preview survives a reload of the same tab.
 * - A file whose first bytes hold a NUL is treated as binary: it gets no text preview, because
 *   decoding it as text would show the reader something the file does not say.
 *
 * Every storage access is wrapped; a blocked or full sessionStorage only costs the reload case.
 */

export const RAW_PREVIEW_BYTES = 64 * 1024;

export interface RawPreview {
  filename: string;
  /** The whole file's size in bytes. */
  size: number;
  /** How many bytes the preview covers: `min(size, RAW_PREVIEW_BYTES)`. */
  previewBytes: number;
  /** `true` when the first bytes hold a NUL; the preview text is then empty. */
  binary: boolean;
  text: string;
}

const files = new Map<string, File>();

function storageKey(fileId: string): string {
  return `xtalate.raw.${fileId}`;
}

/** Decode a byte prefix as UTF-8, dropping a multi-byte character the cut split in two. */
export function decodePreview(bytes: Uint8Array, truncated: boolean): { binary: boolean; text: string } {
  if (bytes.includes(0)) return { binary: true, text: "" };
  let text = new TextDecoder("utf-8").decode(bytes);
  if (truncated) text = text.replace(/�+$/, "");
  return { binary: false, text };
}

/** The first `count` bytes of a Blob (`FileReader` where a runtime lacks `Blob.arrayBuffer`, as jsdom does). */
export async function readBytes(blob: Blob, count: number): Promise<Uint8Array> {
  const part = blob.slice(0, count);
  if (typeof part.arrayBuffer === "function") return new Uint8Array(await part.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(part);
  });
}

export async function rememberRawUpload(fileId: string, file: File): Promise<void> {
  files.set(fileId, file);
  const previewBytes = Math.min(file.size, RAW_PREVIEW_BYTES);
  let preview: RawPreview;
  try {
    const bytes = await readBytes(file, previewBytes);
    preview = { filename: file.name, size: file.size, previewBytes, ...decodePreview(bytes, previewBytes < file.size) };
  } catch {
    return;
  }
  try {
    window.sessionStorage.setItem(storageKey(fileId), JSON.stringify(preview));
  } catch {
    /* blocked or full: the in-memory File still serves this tab */
  }
}

function isPreview(value: unknown): value is RawPreview {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.filename === "string" &&
    typeof v.size === "number" &&
    typeof v.previewBytes === "number" &&
    typeof v.binary === "boolean" &&
    typeof v.text === "string"
  );
}

export function readRawPreview(fileId: string): RawPreview | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey(fileId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isPreview(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** The uploaded `File`, when this tab sent it and has not reloaded since. */
export function rawUploadFile(fileId: string): File | null {
  return files.get(fileId) ?? null;
}

/** Test seam: forget every remembered upload. */
export function clearRawUploads(): void {
  files.clear();
}
