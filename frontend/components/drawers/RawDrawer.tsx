"use client";

import { useEffect, useState } from "react";
import {
  RAW_PREVIEW_BYTES,
  decodePreview,
  rawUploadFile,
  readBytes,
  readRawPreview,
  type RawPreview,
} from "@/lib/drawers/rawUpload";

/**
 * The Raw drawer (pipeline bench S4, D308): the first 64 KiB of the uploaded file as text, with
 * line numbers, and a way to download the original.
 *
 * The service never sends an upload back, so this drawer shows only what this browser kept when it
 * sent the file (see `lib/drawers/rawUpload.ts`). When it kept nothing, it says so; it never shows
 * a reconstruction, because the raw view's whole point is the file's own bytes.
 */

type RawState = { status: "loading" } | { status: "absent" } | { status: "ready"; preview: RawPreview };

async function previewFromFile(file: File): Promise<RawPreview> {
  const previewBytes = Math.min(file.size, RAW_PREVIEW_BYTES);
  const bytes = await readBytes(file, previewBytes);
  return { filename: file.name, size: file.size, previewBytes, ...decodePreview(bytes, previewBytes < file.size) };
}

function bytes(n: number): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? "byte" : "bytes"}`;
}

export function RawDrawer({ fileId }: { fileId: string }) {
  const [state, setState] = useState<RawState>({ status: "loading" });
  const [file, setFile] = useState<File | null>(null);
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const held = rawUploadFile(fileId);
    setFile(held);
    if (held) {
      previewFromFile(held).then(
        (preview) => !cancelled && setState({ status: "ready", preview }),
        () => !cancelled && setState({ status: "absent" }),
      );
    } else {
      const stored = readRawPreview(fileId);
      setState(stored ? { status: "ready", preview: stored } : { status: "absent" });
    }
    return () => {
      cancelled = true;
    };
  }, [fileId]);

  useEffect(() => {
    if (!file || typeof URL.createObjectURL !== "function") return;
    const url = URL.createObjectURL(file);
    setHref(url);
    return () => {
      URL.revokeObjectURL(url);
      setHref(null);
    };
  }, [file]);

  if (state.status === "loading") {
    return (
      <p role="status" className="text-sm text-muted">
        Reading the file…
      </p>
    );
  }

  if (state.status === "absent") {
    return (
      <div data-testid="raw-absent" className="space-y-2 text-sm text-body">
        <p className="font-medium text-strong">This browser does not hold this file&apos;s bytes.</p>
        <p className="text-muted">
          The service does not send an upload back, so the raw view is available only in the browser
          tab that uploaded the file. Upload it again here to read it.
        </p>
      </div>
    );
  }

  const { preview } = state;
  const lines = preview.text.split("\n");
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p data-testid="raw-extent" className="text-xs text-muted">
          {preview.binary
            ? `${bytes(preview.size)}, binary`
            : `Showing ${bytes(preview.previewBytes)} of ${bytes(preview.size)}`}
        </p>
        {href ? (
          <a
            href={href}
            download={preview.filename}
            className="text-sm text-accent-text underline underline-offset-2"
          >
            Download the original
          </a>
        ) : (
          <p className="text-xs text-faint">The original can be downloaded only before this tab reloads.</p>
        )}
      </div>
      {preview.binary ? (
        <p data-testid="raw-binary" className="text-sm text-body">
          This file holds NUL bytes, so it is binary and has no text preview.
        </p>
      ) : (
        <div
          role="region"
          aria-label={`Contents of ${preview.filename}`}
          tabIndex={0}
          className="overflow-x-auto rounded border border-line bg-well focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ol data-testid="raw-lines" className="py-2 font-mono text-xs leading-5 text-strong">
            {lines.map((line, index) => (
              <li key={index} className="flex">
                <span aria-hidden="true" className="w-12 shrink-0 select-none pr-3 text-right text-faint">
                  {index + 1}
                </span>
                <span className="whitespace-pre pr-3">{line === "" ? " " : line}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
