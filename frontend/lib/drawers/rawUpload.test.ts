import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RAW_PREVIEW_BYTES,
  clearRawUploads,
  decodePreview,
  rawUploadFile,
  readRawPreview,
  rememberRawUpload,
} from "./rawUpload";

/**
 * What the uploading browser keeps of a file for the Raw drawer (pipeline bench S4, D308): the
 * `File` itself for this page's life, and a ≤64 KiB preview in sessionStorage for a reload.
 */

const encode = (text: string) => new TextEncoder().encode(text);

beforeEach(() => {
  window.sessionStorage.clear();
  clearRawUploads();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("decodePreview", () => {
  it("decodes text as UTF-8", () => {
    expect(decodePreview(encode("2\nH 0 0 0\n"), false)).toEqual({ binary: false, text: "2\nH 0 0 0\n" });
  });

  it("calls a file with a NUL byte binary and shows none of it", () => {
    expect(decodePreview(new Uint8Array([65, 0, 66]), false)).toEqual({ binary: true, text: "" });
  });

  it("drops a multi-byte character the cut split in half, but only at a cut", () => {
    const cut = encode("Å").slice(0, 1); // the first byte of a two-byte sequence
    const bytes = new Uint8Array([...encode("ab"), ...cut]);
    expect(decodePreview(bytes, true).text).toBe("ab");
    expect(decodePreview(bytes, false).text).toBe("ab�");
  });
});

describe("rememberRawUpload", () => {
  it("holds the File and stores a preview under the file's key", async () => {
    const file = new File(["3\ncomment\n"], "water.xyz");
    await rememberRawUpload("f1", file);
    expect(rawUploadFile("f1")).toBe(file);
    expect(rawUploadFile("f2")).toBeNull();
    expect(JSON.parse(window.sessionStorage.getItem("xtalate.raw.f1") ?? "null")).toMatchObject({
      filename: "water.xyz",
      size: 10,
      previewBytes: 10,
      binary: false,
      text: "3\ncomment\n",
    });
    expect(readRawPreview("f1")).toMatchObject({ filename: "water.xyz", text: "3\ncomment\n" });
  });

  it("stores only the first 64 KiB of a large file, and says how large the file is", async () => {
    const file = new File(["x".repeat(RAW_PREVIEW_BYTES + 10)], "big.xyz");
    await rememberRawUpload("f1", file);
    const preview = readRawPreview("f1");
    expect(preview?.size).toBe(RAW_PREVIEW_BYTES + 10);
    expect(preview?.previewBytes).toBe(RAW_PREVIEW_BYTES);
    expect(preview?.text).toHaveLength(RAW_PREVIEW_BYTES);
  });

  it("still holds the File when sessionStorage is blocked", async () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });
    const file = new File(["1\n"], "a.xyz");
    await expect(rememberRawUpload("f1", file)).resolves.toBeUndefined();
    expect(rawUploadFile("f1")).toBe(file);
    expect(readRawPreview("f1")).toBeNull();
  });

  it("ignores a stored preview that is not one", () => {
    window.sessionStorage.setItem("xtalate.raw.f1", "{not json");
    expect(readRawPreview("f1")).toBeNull();
    window.sessionStorage.setItem("xtalate.raw.f1", JSON.stringify({ filename: "a" }));
    expect(readRawPreview("f1")).toBeNull();
  });
});
