import { describe, expect, it } from "vitest";
import { activeFileIdFrom } from "./activeFile";

describe("activeFileIdFrom", () => {
  it("reads the id from every per-file route", () => {
    expect(activeFileIdFrom("/f/abc")).toBe("abc");
    expect(activeFileIdFrom("/f/abc/convert")).toBe("abc");
    expect(activeFileIdFrom("/f/abc/report/c1")).toBe("abc");
  });

  it("is null off a per-file route", () => {
    expect(activeFileIdFrom("/")).toBeNull();
    expect(activeFileIdFrom("/formats/xyz")).toBeNull();
    expect(activeFileIdFrom("/files/abc")).toBeNull();
    expect(activeFileIdFrom("/f/")).toBeNull();
    expect(activeFileIdFrom(null)).toBeNull();
    expect(activeFileIdFrom(undefined)).toBeNull();
  });
});
